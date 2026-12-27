"use client";
import type { AnalyzerTier, AnalyzerTierLimits } from "@/lib/repo-analyzer/tiers";
interface FeatureGateProps { tier: AnalyzerTier; feature: keyof AnalyzerTierLimits["features"]; featureLabel: string; className?: string; children: React.ReactNode }
export function FeatureGate({ children }: FeatureGateProps) { return <>{children}</>; }
