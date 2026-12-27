import { WorkerStore } from './worker-store';

// Compatibility name retained for existing cache callers; no Redis service.
export const redis = new WorkerStore();

// Cache keys for various data types
export const CACHE_KEYS = {
  repoMetadata: (owner: string, repo: string) => `repo:${owner}/${repo}`,
  issuesList: (owner: string, repo: string, labels: string) => `issues:${owner}/${repo}:${labels}`,
  githubSearch: (query: string) => `github:search:${query}`,
  ruleIssues: (ruleId: string) => `issues:rule:${ruleId}`,
  githubRateLimit: () => 'github:ratelimit',
  middlewareRateLimit: (ip: string) => `ratelimit:middleware:${ip}`,
  cronLock: (jobName: string) => `lock:cron:${jobName}`,
};

// Cache TTLs (in seconds)
export const CACHE_TTL = {
  repoMetadata: 3600,
  issuesList: 900,
  rateLimit: 60,
  cronLock: 600,
};

// Cache configuration for different data types
const CACHE_CONFIG = {
  contributors: { ttl: 300, staleWhileRevalidate: 600 },
  profile: { ttl: 180, staleWhileRevalidate: 360 },
  userProfile: { ttl: 300, staleWhileRevalidate: 600 },
  prValidation: { ttl: 180, staleWhileRevalidate: 360 },
  search: { ttl: 60, staleWhileRevalidate: 120 },
  repo: { ttl: 3600, staleWhileRevalidate: 7200 },
  issues: { ttl: 300, staleWhileRevalidate: 600 },
} as const;

type CacheType = keyof typeof CACHE_CONFIG;

export function getCacheTTL(type: CacheType): number {
  return CACHE_CONFIG[type]?.ttl || 60;
}

export function getStaleWhileRevalidate(type: CacheType): number {
  return CACHE_CONFIG[type]?.staleWhileRevalidate || 180;
}

export function makeCacheKey(namespace: string, ...parts: (string | number)[]): string {
  return `${namespace}:${parts.join(':')}`;
}

// Optimized get cache
export async function getOptimizedCache<T>(key: string): Promise<T | null> {
  try {
    const data = await redis.get(key);
    return data as T | null;
  } catch {
    return null;
  }
}

// Optimized set cache
export async function setOptimizedCache<T>(key: string, data: T, ttlSeconds: number): Promise<void> {
  try {
    await redis.setex(key, ttlSeconds, data);
  } catch {
    // Silently fail
  }
}

// Get or set with a fixed write-time TTL. Hot entries must still expire so
// upstream changes become visible; renewing TTL on every hit starves refresh.
export async function getOrSetCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  type: CacheType
): Promise<{ data: T; cached: boolean }> {
  const ttl = getCacheTTL(type);
  
  const cached = await getOptimizedCache<T>(key);
  if (cached) {
    return { data: cached, cached: true };
  }
  
  const data = await fetcher();
  setOptimizedCache(key, data, ttl).catch(() => {});
  
  return { data, cached: false };
}

// Atomic fixed-window rate limiter: one HTTP round trip, no orphaned counter.
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  failOpen = true
): Promise<{ allowed: boolean; remaining: number; reset: number }> {
  try {
    const [current, ttlAfter] = await redis.incrementWindow(key, windowSeconds);
    const remaining = Math.max(0, limit - current);
    const reset =
      Date.now() +
      (ttlAfter > 0 ? ttlAfter * 1000 : windowSeconds * 1000);

    return {
      allowed: current <= limit,
      remaining,
      reset: Math.floor(reset / 1000),
    };
  } catch {
    // Redis unavailable — allow the request through
    return {
      allowed: failOpen,
      remaining: failOpen ? limit : 0,
      reset: Math.floor(Date.now() / 1000) + windowSeconds,
    };
  }
}

// Helper function to get cached data or fetch and cache
export async function getCachedOrFetch<T>(
  key: string,
  ttl: number,
  fetchFn: () => Promise<T>
): Promise<T> {
  const cached = await redis.get<T>(key);
  if (cached) {
    return cached;
  }
  
  const data = await fetchFn();
  await redis.setex(key, ttl, data);
  return data;
}

// Delete multiple keys efficiently
export async function deleteKeys(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  
  if (keys.length === 1) {
    await redis.del(keys[0]);
    return;
  }
  
  const pipeline = redis.pipeline();
  for (const key of keys) {
    pipeline.del(key);
  }
  await pipeline.exec();
}

export default redis;
