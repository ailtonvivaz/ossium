import { redis } from '@/lib/redis';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

export const runtime = 'nodejs';

function getClientIp(requestHeaders: Headers): string {
  const forwarded = requestHeaders.get('x-forwarded-for');
  const realIp = requestHeaders.get('x-real-ip');

  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  if (realIp) {
    return realIp;
  }

  return 'unknown';
}

/** Status only — no unauthenticated DELETE (would allow clearing rate limits). */
export async function GET() {
  const requestHeaders = await headers();
  const ip = getClientIp(requestHeaders);

  // Must match middleware key: `ratelimit:${ip}`
  const key = `ratelimit:${ip}`;
  const count = (await redis.get<number>(key)) || 0;
  const ttl = await redis.ttl(key);
  const limit = 600;

  return NextResponse.json({
    currentCount: count,
    limit,
    remaining: Math.max(0, limit - count),
    resetIn: ttl > 0 ? ttl : 0,
  });
}
