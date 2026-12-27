import { UAParser } from "ua-parser-js";

export interface ClientInfo {
  ip: string | null;
  ua: string | null;
  deviceLabel: string | null;
  location: string | null;
}

export function isPrivateIp(ip: string): boolean {
  if (/^(0000:){7}0000$/.test(ip)) return true;
  if (/^(0000:){7}0001$/.test(ip)) return true;
  return /^(::1|::|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|0\.|::ffff:)/.test(ip);
}

export function getClientInfoFromHeaders(h: {
  get(name: string): string | null;
}): ClientInfo {
  const rawIp = (
    h.get("cf-connecting-ip")
    || h.get("x-forwarded-for")?.split(",")[0]?.trim()
    || h.get("x-real-ip")
    || h.get("x-vercel-ip-address")
    || null
  );
  const ip = rawIp && !isPrivateIp(rawIp) ? rawIp : null;
  const ua = h.get("user-agent") || null;
  let deviceLabel: string | null = null;
  if (ua) {
    try {
      const parser = new UAParser(ua);
      const browser = parser.getBrowser().name;
      const os = parser.getOS().name;
      deviceLabel = [browser, os].filter(Boolean).join(" — ") || ua.slice(0, 120);
    } catch {
      deviceLabel = ua.slice(0, 120);
    }
  }

  const country = h.get("cf-ipcountry") || h.get("x-vercel-ip-country") || null;
  const city = h.get("x-vercel-ip-city") || null;
  const region = h.get("x-vercel-ip-country-region") || null;
  const location = [city, region, country].filter(Boolean).join(", ") || null;
  return { ip, ua, deviceLabel, location };
}

const ipLocationCache = new Map<string, { location: string; expiresAt: number }>();
const IP_LOCATION_CACHE_TTL_MS = 60 * 60 * 1000;
const IP_LOCATION_CACHE_MAX = 1000;

/**
 * Resolves a formatted "City, Region, Country" string for an IP via ipapi.co.
 * Falls back to the platform-provided headers first (see getClientInfoFromHeaders);
 * this is used when those headers are missing (e.g. non-Vercel hosts).
 * Cached in-memory for 1 hour (plus Next.js fetch revalidate) to stay under
 * the ipapi.co free-tier quota. Never throws — returns null on any failure.
 */
export async function resolveIpLocation(ip: string): Promise<string | null> {
  if (!ip || isPrivateIp(ip)) return null;

  const cached = ipLocationCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) return cached.location;

  try {
    const res = await fetch(`https://ipapi.co/${ip}/json/`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      city?: string | null;
      region?: string | null;
      country_name?: string | null;
    };
    const location =
      [data.city, data.region, data.country_name].filter(Boolean).join(", ") ||
      null;
    if (location) {
      ipLocationCache.set(ip, {
        location,
        expiresAt: Date.now() + IP_LOCATION_CACHE_TTL_MS,
      });
      if (ipLocationCache.size > IP_LOCATION_CACHE_MAX) {
        const oldest = ipLocationCache.keys().next().value;
        if (oldest !== undefined) ipLocationCache.delete(oldest);
      }
    }
    return location;
  } catch {
    return null;
  }
}

/** Like getClientInfoFromHeaders, but resolves location via IP lookup when the
 *  platform-provided geo headers are absent. */
export async function getClientInfoWithLocation(h: {
  get(name: string): string | null;
}): Promise<ClientInfo> {
  const info = getClientInfoFromHeaders(h);
  if (!info.location && info.ip) {
    const location = await resolveIpLocation(info.ip);
    if (location) return { ...info, location };
  }
  return info;
}
