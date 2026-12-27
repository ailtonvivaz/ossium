/**
 * Rate Limiting Utility
 * Protects API routes from abuse and DDoS attacks
 */

import { rateLimit as distributedRateLimit } from './redis';

interface RateLimitConfig {
  interval: number; // Time window in milliseconds
  uniqueTokenPerInterval: number; // Max requests per interval
}

/**
 * Distributed fixed-window rate limiter. Sensitive routes fail closed.
 */
export function rateLimit(config: RateLimitConfig) {
  return {
    check: async (identifier: string): Promise<{ success: boolean; remaining: number; resetTime: number }> => {
      const result = await distributedRateLimit(`limit:${config.interval}:${config.uniqueTokenPerInterval}:${identifier}`,
        config.uniqueTokenPerInterval, Math.ceil(config.interval / 1000), false);
      return { success: result.allowed, remaining: result.remaining, resetTime: result.reset * 1000 };
    },
  };
}

/**
 * Get client IP from request headers
 */
export function getClientIp(req: Request): string {
  const cloudflareIp = req.headers.get('cf-connecting-ip');
  if (cloudflareIp) return cloudflareIp;
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIp) {
    return realIp;
  }
  
  return 'unknown';
}

/**
 * Predefined rate limiters for different use cases
 */
export const rateLimiters = {
  // Strict rate limit for public APIs
  strict: rateLimit({
    interval: 60 * 1000, // 1 minute
    uniqueTokenPerInterval: 10, // 10 requests per minute
  }),
  
  // Moderate rate limit for authenticated users
  moderate: rateLimit({
    interval: 60 * 1000, // 1 minute
    uniqueTokenPerInterval: 30, // 30 requests per minute
  }),
  
  // Lenient rate limit for internal APIs
  lenient: rateLimit({
    interval: 60 * 1000, // 1 minute
    uniqueTokenPerInterval: 100, // 100 requests per minute
  }),
};
