/**
 * Repo Analyzer tiers mapped to OSSium Free / Premium.
 *
 * - free: logged-in non-premium users
 * - premium: active OSSium Premium subscribers
 *
 * (Anonymous users are redirected to login for this dashboard feature.)
 */

export type AnalyzerTier = "free" | "premium";

export interface AnalyzerTierLimits {
  dailyAnalyses: number;
  features: {
    aiInsights: boolean;
    dataFlow: boolean;
    issues: boolean;
    downloadText: boolean;
    downloadMarkdown: boolean;
    downloadPdf: boolean;
    shareCard: boolean;
    dependencyGraph: boolean;
  };
}

export const ANALYZER_TIER_CONFIG: Record<AnalyzerTier, AnalyzerTierLimits> = {
  free: {
    dailyAnalyses: 44,
    features: {
      aiInsights: true,
      dataFlow: true,
      issues: true,
      downloadText: true,
      downloadMarkdown: true,
      downloadPdf: true,
      shareCard: true,
      dependencyGraph: true,
    },
  },
  premium: {
    dailyAnalyses: 44,
    features: {
      aiInsights: true,
      dataFlow: true,
      issues: true,
      downloadText: true,
      downloadMarkdown: true,
      downloadPdf: true,
      shareCard: true,
      dependencyGraph: true,
    },
  },
};

export function getAnalyzerTierLimits(tier: AnalyzerTier): AnalyzerTierLimits {
  return ANALYZER_TIER_CONFIG[tier];
}

export function canAccessAnalyzerFeature(
  tier: AnalyzerTier,
  feature: keyof AnalyzerTierLimits["features"],
): boolean {
  return ANALYZER_TIER_CONFIG[tier].features[feature];
}

export function getAnalyzerGateMessage(
  tier: AnalyzerTier,
  feature: keyof AnalyzerTierLimits["features"],
): { title: string; description: string; action: "upgrade" } | null {
  if (canAccessAnalyzerFeature(tier, feature)) return null;

  return {
    title: "Upgrade to Premium",
    description:
      "Unlock full AI insights, data flow diagrams, dependency maps, and 44 analyses per day.",
    action: "upgrade",
  };
}
