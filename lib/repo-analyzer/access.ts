/**
 * Analyzer entitlement + daily quota.
 * All users have the same free daily quota and feature set.
 */

import { and, count, eq, gte, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { analysisRequest } from "@/lib/db/schema";
import { getClientIp } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import {
  type AnalyzerTier,
  type AnalyzerTierLimits,
  getAnalyzerTierLimits,
} from "./tiers";

export interface AnalyzerAccess {
  userId: string | null;
  isAuthenticated: boolean;
  isPremium: boolean;
  tier: AnalyzerTier;
  limit: number;
  remaining: number;
  allowed: boolean;
  features: AnalyzerTierLimits["features"];
}

/** Count analyses already recorded today for this user/IP. */
export async function getTodayAnalysisCount(
  userId: string | null,
  ip: string,
): Promise<{ count: number; ok: boolean }> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  try {
    const [row] = await db
      .select({ value: count() })
      .from(analysisRequest)
      .where(
        userId
          ? and(
              eq(analysisRequest.userId, userId),
              gte(analysisRequest.createdAt, startOfDay),
            )
          : and(
              eq(analysisRequest.ip, ip),
              isNull(analysisRequest.userId),
              gte(analysisRequest.createdAt, startOfDay),
            ),
      );
    return { count: Number(row?.value ?? 0), ok: true };
  } catch (err) {
    console.error("[RepoAnalyzer] usage count failed:", err);
    return { count: 0, ok: false };
  }
}

export async function getAnalyzerAccess(
  request: Request,
): Promise<AnalyzerAccess> {
  const session = await getSession();
  const userId = session?.user?.id ?? null;
  const ip = getClientIp(request);
  const isPremium = false; // Legacy response field; all users receive the same free access.
  const tier: AnalyzerTier = "premium";
  const limits = getAnalyzerTierLimits(tier);
  const dailyLimit = limits.dailyAnalyses;

  const { count: todayCount, ok: countOk } = await getTodayAnalysisCount(
    userId,
    ip,
  );
  const countFailed = !countOk;

  if (countFailed) {
    return {
      userId,
      isAuthenticated: !!userId,
      isPremium,
      tier,
      limit: dailyLimit,
      remaining: 0,
      allowed: false,
      features: limits.features,
    };
  }

  const remaining = Math.max(0, dailyLimit - todayCount);

  return {
    userId,
    isAuthenticated: !!userId,
    isPremium,
    tier,
    limit: dailyLimit,
    remaining,
    allowed: todayCount < dailyLimit,
    features: limits.features,
  };
}
