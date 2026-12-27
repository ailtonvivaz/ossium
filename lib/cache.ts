import { redis, getOptimizedCache, setOptimizedCache, getOrSetCache, getCacheTTL, makeCacheKey } from './redis';

/**
 * Redis-backed cache with optimized TTL and reduced writes
 */

export async function getCache<T>(key: string): Promise<T | null> {
    return getOptimizedCache<T>(key);
}

export async function setCache<T>(key: string, data: T, ttlSeconds: number): Promise<void> {
    // Don't cache error responses or empty data
    if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
        return;
    }
    
    // Fire and forget - don't block request for cache writes
    setOptimizedCache(key, data, ttlSeconds).catch(() => {});
}

export async function deleteCache(key: string): Promise<void> {
    try {
        await redis.del(key);
    } catch {
        // Silently fail
    }
}

/**
 * Smart cache get with automatic TTL selection
 */
export async function getSmartCache<T>(
    key: string,
    cacheType: 'contributors' | 'profile' | 'userProfile' | 'prValidation' | 'search' | 'repo' | 'issues',
    fetcher: () => Promise<T>
): Promise<{ data: T; cached: boolean }> {
    return getOrSetCache(key, fetcher, cacheType);
}

/**
 * Check if we should skip caching based on response size or content
 */
function shouldCache(data: unknown): boolean {
    if (!data) return false;
    
    // Don't cache error responses
    if (typeof data === 'object' && data !== null && 'error' in data) {
        return false;
    }
    
    // Check response size (don't cache huge responses)
    const jsonString = JSON.stringify(data);
    if (jsonString.length > 500000) { // 500KB limit
        console.warn('Skipping cache for large response:', jsonString.length);
        return false;
    }
    
    return true;
}

/**
 * Cache with conditional writes - only writes if data is valid
 */
export async function setCacheConditional<T>(
    key: string,
    data: T,
    ttlSeconds: number
): Promise<void> {
    if (!shouldCache(data)) {
        return;
    }
    
    // Fire and forget - non-blocking cache write
    setOptimizedCache(key, data, ttlSeconds).catch(() => {});
}

export async function clearCache(pattern?: string): Promise<void> {
    if (!pattern) {
        console.warn('Full cache clear requested. Skipping for safety.');
        return;
    }

    try {
        const totalDeleted = await redis.clearPrefix(pattern);

        if (totalDeleted > 0) {
            console.log(`Cleared ${totalDeleted} cache keys matching: ${pattern}*`);
        }
    } catch (error) {
        console.error('Cache Clear Error:', error);
    }
}

export { makeCacheKey, getCacheTTL };

const cacheExports = { getCache, setCache, deleteCache, clearCache, getCacheTTL, makeCacheKey };
export default cacheExports;