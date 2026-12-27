import { redis, CACHE_KEYS, CACHE_TTL } from '@/lib/redis';
import { waitForWindowPermit } from '../window-permit';

/**
 * Check if we can make a GitHub API call without hitting rate limits
 * Returns true if we can proceed, false if we should wait
 */
export async function checkRateLimit(): Promise<boolean> {
  const key = CACHE_KEYS.githubRateLimit();
  // Atomically increment and get the new value
  const [count] = await redis.incrementWindow(key, CACHE_TTL.rateLimit);
  
  // Max 50 calls per minute to be safe (GitHub allows 60)
  if (count > 50) {
    return false;
  }
  
  return true;
}

/**
 * Wait for rate limit to reset if needed
 */
export async function waitForRateLimit(): Promise<void> {
  await waitForWindowPermit(() => redis.incrementWindow(CACHE_KEYS.githubRateLimit(), CACHE_TTL.rateLimit), 50);
}

/**
 * Execute a function with rate limiting
 */
export async function withRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  await waitForRateLimit();
  return fn();
}
