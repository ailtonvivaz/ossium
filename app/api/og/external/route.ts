import alternatives from "@/data/oss-alternatives.json";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
const allowedHosts = new Set<string>();
for (const entry of alternatives) {
  for (const value of [entry.proprietaryUrl, ...entry.alternatives.map(item => item.websiteUrl)]) {
    if (!value) continue;
    try { allowedHosts.add(new URL(value).hostname.toLowerCase()); } catch { /* Ignore malformed source links. */ }
  }
}


const ogLimiter = rateLimit({
  interval: 60 * 1000,
  uniqueTokenPerInterval: 40,
});

/** Simple in-memory cache so we don't re-scrape the same URL constantly */
const cache = new Map<string, { data: OgPayload; expires: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour
const MAX_CACHE = 500;

export interface OgPayload {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
  favicon: string | null;
  author: string | null;
}

function isPrivateHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "0" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".localhost") ||
    h.endsWith(".lan")
  ) {
    return true;
  }

  // IPv4 private / link-local / loopback / CGNAT
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const parts = ipv4.slice(1).map(Number);
    if (parts.some((n) => n > 255)) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
  }

  // IPv4-mapped IPv6 (:ffff:x.x.x.x)
  const mapped = h.match(/^:ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/i);
  if (mapped) return isPrivateHostname(mapped[1]);

  // IPv6 loopback / ULA / link-local
  if (h.includes(":")) {
    if (h === "::" || h === "::1") return true;
    if (h.startsWith("fc") || h.startsWith("fd")) return true; // ULA
    if (h.startsWith("fe8") || h.startsWith("fe9") || h.startsWith("fea") || h.startsWith("feb")) {
      return true; // link-local fe80::/10
    }
  }

  return false;
}

function validateUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (isPrivateHostname(u.hostname) || !allowedHosts.has(u.hostname.toLowerCase())) return null;
    return u;
  } catch {
    return null;
  }
}

/** Follow redirects manually so every hop is re-validated (blocks open-redirect SSRF). */
async function fetchWithSafeRedirects(
  startUrl: URL,
  init: RequestInit,
  maxRedirects = 5
): Promise<Response> {
  let current = startUrl;
  for (let i = 0; i <= maxRedirects; i++) {
    const res = await fetch(current.href, {
      ...init,
      redirect: "manual",
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        throw new Error("Redirect without Location header");
      }
      let next: URL;
      try {
        next = new URL(location, current);
      } catch {
        throw new Error("Invalid redirect URL");
      }
      const safe = validateUrl(next.href);
      if (!safe) {
        throw new Error("Blocked redirect to disallowed host");
      }
      current = safe;
      continue;
    }

    return res;
  }
  throw new Error("Too many redirects");
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

function metaContent(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name|itemprop)=["']${key}["'][^>]+content=["']([^"']+)["'][^>]*>`,
        "i"
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name|itemprop)=["']${key}["'][^>]*>`,
        "i"
      ),
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m?.[1]) return decodeEntities(m[1].trim());
    }
  }
  return null;
}

function extractTitle(html: string): string | null {
  const og = metaContent(html, ["og:title", "twitter:title"]);
  if (og) return og;
  const m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return m?.[1] ? decodeEntities(m[1].trim()) : null;
}

function resolveUrl(base: URL, maybeRelative: string | null): string | null {
  if (!maybeRelative) return null;
  try {
    return new URL(maybeRelative, base).href;
  } catch {
    return null;
  }
}

function extractFavicon(html: string, pageUrl: URL): string | null {
  const patterns = [
    /<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["'][^>]*>/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:shortcut )?icon["'][^>]*>/i,
    /<link[^>]+rel=["']apple-touch-icon["'][^>]+href=["']([^"']+)["'][^>]*>/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return resolveUrl(pageUrl, m[1]);
  }
  return `${pageUrl.origin}/favicon.ico`;
}

async function fetchOg(pageUrl: URL): Promise<OgPayload> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetchWithSafeRedirects(pageUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; OssiumBot/1.0; +https://ossium.in)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      return {
        url: pageUrl.href,
        title: null,
        description: null,
        image: null,
        siteName: null,
        favicon: null,
        author: null,
      };
    }

    const contentType = res.headers.get("content-type") || "";
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml") &&
      contentType !== ""
    ) {
      // Non-HTML (pdf, image, etc.) — still return hostname as soft title
      return {
        url: pageUrl.href,
        title: pageUrl.hostname,
        description: null,
        image: contentType.startsWith("image/") ? pageUrl.href : null,
        siteName: pageUrl.hostname,
        favicon: `${pageUrl.origin}/favicon.ico`,
        author: null,
      };
    }

    // Read at most ~400KB
    const reader = res.body?.getReader();
    if (!reader) {
      return {
        url: pageUrl.href,
        title: null,
        description: null,
        image: null,
        siteName: null,
        favicon: null,
        author: null,
      };
    }

    const decoder = new TextDecoder();
    let html = "";
    const maxBytes = 400_000;
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (received >= maxBytes || /<\/head>/i.test(html)) {
        reader.cancel().catch(() => {});
        break;
      }
    }

    const title = extractTitle(html);
    const description = metaContent(html, [
      "og:description",
      "twitter:description",
      "description",
    ]);
    const image = resolveUrl(
      pageUrl,
      metaContent(html, ["og:image", "og:image:url", "twitter:image", "twitter:image:src"])
    );
    const siteName =
      metaContent(html, ["og:site_name"]) || pageUrl.hostname.replace(/^www\./, "");
    const favicon = extractFavicon(html, pageUrl);
    const author = metaContent(html, ["author", "article:author"]);

    return {
      url: pageUrl.href,
      title: title || siteName || pageUrl.hostname,
      description,
      image,
      siteName,
      favicon,
      author,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limitCheck = await ogLimiter.check(`og:${ip}`);
  if (!limitCheck.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  const raw = request.nextUrl.searchParams.get("url");
  if (!raw) {
    return NextResponse.json({ error: "url is required" }, { status: 400 });
  }

  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    /* use raw */
  }

  const pageUrl = validateUrl(decoded);
  if (!pageUrl) {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  const cacheKey = pageUrl.href;

  try {
    const cached = cache.get(cacheKey);
    if (cached && cached.expires > Date.now()) {
      return NextResponse.json(cached.data, {
        headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
      });
    }

    const data = await fetchOg(pageUrl);

    if (cache.size >= MAX_CACHE) {
      // Drop oldest entry
      const first = cache.keys().next().value;
      if (first) cache.delete(first);
    }
    cache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL_MS });

    const available = !!(data.title || data.image);
    return NextResponse.json(
      { ...data, available },
      {
        headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
      }
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json(
        { error: "Timeout", available: false },
        { status: 504 }
      );
    }
    // SSL/TLS failures, DNS errors, network errors — return empty payload instead of 500
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes("SSL") ||
      msg.includes("ssl") ||
      msg.includes("fetch failed") ||
      msg.includes("ENOTFOUND") ||
      msg.includes("ECONNREFUSED") ||
      msg.includes("ERR_")
    ) {
      const emptyPayload: OgPayload = {
        url: request.nextUrl.searchParams.get("url") ?? "unknown",
        title: null,
        description: null,
        image: null,
        siteName: null,
        favicon: null,
        author: null,
      };
      if (cache.size >= MAX_CACHE) {
        const first = cache.keys().next().value;
        if (first) cache.delete(first);
      }
      cache.set(cacheKey, { data: emptyPayload, expires: Date.now() + CACHE_TTL_MS });
      return NextResponse.json(
        { ...emptyPayload, available: false },
        {
          headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
        }
      );
    }
    console.error("OG fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Open Graph data", available: false },
      { status: 500 }
    );
  }
}
