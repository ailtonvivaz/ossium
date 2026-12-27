/**
 * Burst IP limiter + analysis request recording.
 * Daily quota checks live in access.ts (getAnalyzerAccess).
 */

import { lt } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { analysisRequest } from "@/lib/db/schema";
import { getClientIp } from "@/lib/rate-limit";

/** In-memory burst limiter: max 10 req / minute per IP */
const burstStore = new Map<string, { count: number; resetTime: number }>();

export function checkBurstRateLimit(ip: string): {
  allowed: boolean;
  remaining: number;
} {
  const WINDOW_MS = 60_000;
  const MAX = 10;
  const now = Date.now();
  const entry = burstStore.get(ip);

  if (!entry || entry.resetTime < now) {
    burstStore.set(ip, { count: 1, resetTime: now + WINDOW_MS });
    return { allowed: true, remaining: MAX - 1 };
  }

  if (entry.count >= MAX) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: MAX - entry.count };
}

export function getAnalyzerClientIp(request: Request): string {
  return getClientIp(request);
}

/**
 * Persist one analysis toward daily quota.
 * @returns true if inserted; false on failure (caller may fail free tier closed).
 */
export async function recordAnalysisRequest(
  ip: string,
  repoUrl: string,
  userId: string | null,
): Promise<boolean> {
  try {
    await db.insert(analysisRequest).values({
      id: nanoid(),
      ip,
      repoUrl,
      userId,
      createdAt: new Date(),
    });
    return true;
  } catch (err) {
    console.error("[RepoAnalyzer] failed to record analysis request:", err);
    return false;
  }
}

export async function cleanupOldRequests(): Promise<void> {
  try {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    await db
      .delete(analysisRequest)
      .where(lt(analysisRequest.createdAt, twoDaysAgo));
  } catch (err) {
    console.error("[RepoAnalyzer] cleanup failed:", err);
  }
}
