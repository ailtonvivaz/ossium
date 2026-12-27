/**
 * Accept-header helpers for Markdown for Agents content negotiation.
 * @see https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/
 * @see https://isitagentready.com/.well-known/agent-skills/markdown-negotiation/SKILL.md
 */

export type MediaRange = {
  type: string;
  subtype: string;
  q: number;
};

const MARKDOWN_SUBTYPES = new Set(["markdown", "x-markdown"]);

export function parseAcceptHeader(header: string | null): MediaRange[] {
  if (!header?.trim()) return [];

  return header
    .split(",")
    .map((part) => {
      const segments = part.trim().split(";");
      const media = segments[0]?.trim() ?? "";
      const [type, subtype] = media.split("/").map((s) => s.trim().toLowerCase());
      let q = 1;
      for (let i = 1; i < segments.length; i++) {
        const [k, v] = segments[i].split("=").map((s) => s.trim());
        if (k?.toLowerCase() === "q" && v != null) {
          const parsed = Number.parseFloat(v);
          if (!Number.isNaN(parsed)) q = parsed;
        }
      }
      if (!type || !subtype) return null;
      return { type, subtype, q };
    })
    .filter((r): r is MediaRange => r !== null);
}

function isMarkdownRange(r: MediaRange): boolean {
  if (r.type === "text" && MARKDOWN_SUBTYPES.has(r.subtype)) return true;
  if (r.type === "application" && r.subtype === "markdown") return true;
  return false;
}

function isHtmlRange(r: MediaRange): boolean {
  return r.type === "text" && r.subtype === "html";
}

/**
 * True when the client prefers markdown over HTML.
 * Browsers typically send text/html without text/markdown → false.
 * Agents send Accept: text/markdown → true.
 */
export function prefersMarkdown(accept: string | null): boolean {
  const ranges = parseAcceptHeader(accept);
  if (!ranges.length) return false;

  let mdQ = -1;
  let htmlQ = -1;

  for (const r of ranges) {
    if (isMarkdownRange(r)) mdQ = Math.max(mdQ, r.q);
    if (isHtmlRange(r)) htmlQ = Math.max(htmlQ, r.q);
  }

  if (mdQ <= 0) return false;
  // Explicit markdown wins when HTML is absent or not strictly preferred
  if (htmlQ < 0) return true;
  return mdQ >= htmlQ;
}

/** Rough token estimate (chars/4) for x-markdown-tokens. */
export function estimateMarkdownTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Paths that should negotiate to markdown (document pages).
 * Skip APIs, static assets, and payloads that are already non-HTML.
 */
export function isMarkdownNegotiablePath(pathname: string): boolean {
  if (!pathname || pathname.includes("..")) return false;

  // Already machine formats / conversion endpoint
  if (
    pathname === "/.well-known/markdown" ||
    pathname === "/auth.md" ||
    pathname === "/llms.txt" ||
    pathname === "/llms-full.txt" ||
    pathname === "/ai.txt" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    // Blog moved to blog.ossium.in — old /blog/* URLs should 301, not serve fallback
    pathname === "/blog" ||
    pathname.startsWith("/blog/") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/.well-known/")
  ) {
    return false;
  }

  // Static file extensions (including .md skill manifests)
  if (/\.(?:ico|png|jpe?g|gif|webp|svg|css|js|map|woff2?|ttf|txt|xml|json|md|webmanifest)$/i.test(pathname)) {
    return false;
  }

  return true;
}
