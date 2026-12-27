"use client";

import { useCallback, useEffect, useState } from "react";
import type { AnalyzerTier } from "./tiers";
import { getAnalyzerTierLimits } from "./tiers";

/**
 * Daily quota + premium tier from /api/repo-analyzer/usage
 * (server reads is_premium from Postgres — same as user profile).
 */
export function useAnalyzerUsage(enabled: boolean) {
  const freeLimits = getAnalyzerTierLimits("free");
  const [remaining, setRemaining] = useState(freeLimits.dailyAnalyses);
  const [limit, setLimit] = useState(freeLimits.dailyAnalyses);
  const [isPremium, setIsPremium] = useState(false);
  const [tier, setTier] = useState<AnalyzerTier>("free");
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetch("/api/repo-analyzer/usage", { cache: "no-store" });
      if (!res.ok) {
        setReady(true);
        return;
      }
      const data = await res.json();
      const premium =
        data.isPremium === true || data.tier === "premium";
      const nextTier: AnalyzerTier = premium ? "premium" : "free";
      const nextLimits = getAnalyzerTierLimits(nextTier);

      // How many analyses used today (from server counts)
      const used = Math.max(
        0,
        Number(data.limit ?? nextLimits.dailyAnalyses) -
          Number(data.remaining ?? 0),
      );
      const nextLimit = nextLimits.dailyAnalyses;
      const nextRemaining = Math.max(0, nextLimit - used);

      setIsPremium(premium);
      setTier(nextTier);
      setLimit(nextLimit);
      setRemaining(nextRemaining);
    } catch {
      /* keep previous */
    } finally {
      setReady(true);
    }
  }, [enabled]);

  useEffect(() => {
    if (enabled) void refresh();
    else setReady(false);
  }, [enabled, refresh]);

  return { remaining, limit, isPremium, tier, ready, refresh };
}
