"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import OssCard from "@/components/ui/OssCard";
import { ctaPrimaryClass } from "@/lib/theme/cta-buttons";
import { useCachedSession } from "@/lib/use-cached-session";
import { useAnalysis } from "@/lib/repo-analyzer/use-analysis";
import { useAnalyzerUsage } from "@/lib/repo-analyzer/use-analyzer-access";
import type { BranchInfo } from "@/lib/repo-analyzer/types";
import type { AnalyzerTier } from "@/lib/repo-analyzer/tiers";
import { getAnalyzerTierLimits } from "@/lib/repo-analyzer/tiers";
import { AnalyzerInput } from "@/components/repo-analyzer/AnalyzerInput";
import { AnalyzerResults } from "@/components/repo-analyzer/AnalyzerResults";
import { RecentAnalyses } from "@/components/repo-analyzer/RecentAnalyses";

/**
 * Premium: identical to UserProfileCard —
 *   const isPremium = user?.isPremium ?? false;
 */
export default function RepoAnalyzerClient() {
  const { data: session, isPending: sessionPending } = useCachedSession();
  const loggedIn = !!session?.user;

  // Same as components/ui/dashboard/UserProfileCard.tsx
  const user = session?.user as { isPremium?: boolean } | undefined;
  const isPremium = user?.isPremium ?? false;
  const tier: AnalyzerTier = "premium";

  const { remaining, limit, ready: usageReady, refresh: refreshUsage } =
    useAnalyzerUsage(loggedIn);

  // Cap from session tier (not usage API, which may lag)
  const tierLimits = getAnalyzerTierLimits(tier);
  const displayLimit = tierLimits.dailyAnalyses;
  // usage API may report free cap — recompute remaining against session tier
  const used = Math.max(0, (limit || displayLimit) - (remaining ?? 0));
  const displayRemaining = Math.max(0, displayLimit - used);

  const {
    analyze,
    analyzeBranch,
    refresh,
    reset,
    status,
    result,
    isLoading,
    isComplete,
    hasError,
    isIdle,
    isCached,
    currentBranch,
  } = useAnalysis({ preferredTier: tier });

  const [url, setUrl] = useState("");
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [loadingBranches, setLoadingBranches] = useState(false);

  const fetchBranches = useCallback(async (repoUrl: string) => {
    if (!repoUrl.trim()) return;
    setLoadingBranches(true);
    try {
      const res = await fetch("/api/repo-analyzer/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: repoUrl }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          (err as { error?: string }).error || "Failed to load branches",
        );
      }
      const data = await res.json();
      setBranches(data.branches || []);
      setSelectedBranch(data.defaultBranch || "");
    } catch (e) {
      setBranches([]);
      toast.error(e instanceof Error ? e.message : "Could not load branches");
    } finally {
      setLoadingBranches(false);
    }
  }, []);

  const handleUrlBlur = () => {
    if (url.trim().length > 5) void fetchBranches(url.trim());
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!url.trim()) {
      toast.error("Enter a GitHub repository URL");
      return;
    }
    await analyze(url.trim(), selectedBranch || undefined);
    void refreshUsage();
  };

  const handleBranchChange = async (branch: string) => {
    setSelectedBranch(branch);
    if (isComplete || result?.metadata) {
      await analyzeBranch(branch);
      void refreshUsage();
    }
  };

  const handleReset = () => {
    reset();
    setUrl("");
    setBranches([]);
    setSelectedBranch("");
  };

  const handleOpenRecent = useCallback(
    async (repoFullName: string, branch?: string) => {
      const githubUrl = `https://github.com/${repoFullName}`;
      setUrl(githubUrl);
      if (branch) setSelectedBranch(branch);
      await analyze(githubUrl, branch);
      void refreshUsage();
    },
    [analyze, refreshUsage],
  );

  if (sessionPending) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-500" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center space-y-4 px-4">
        <OssCard className="p-8">
          <Search className="w-10 h-10 text-emerald-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-white mb-2">
            Repo Analyzer
          </h1>
          <p className="text-sm text-neutral-400 mb-6">
            Sign in to analyze any public GitHub repository with AI-powered
            health scores, architecture diagrams, and actionable insights.
          </p>
          <Link href="/auth" className={ctaPrimaryClass}>
            Sign in to continue
          </Link>
        </OssCard>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Repo Analyzer
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Understand any GitHub codebase — quality, architecture, security,
            and improvements.
          </p>
        </div>
        {usageReady && (
          <div className="text-xs text-neutral-500 shrink-0">
            <span className="text-neutral-300 font-medium">
              {displayRemaining}
            </span>
            /{displayLimit} analyses left today
          </div>
        )}
      </div>

      <AnalyzerInput
        url={url}
        onUrlChange={setUrl}
        onUrlBlur={handleUrlBlur}
        branches={branches}
        selectedBranch={selectedBranch}
        onBranchChange={setSelectedBranch}
        loadingBranches={loadingBranches}
        isLoading={isLoading}
        hasError={hasError}
        showForm={isIdle || hasError}
        status={status}
        onSubmit={handleAnalyze}
      />

      {/* Recent repos — idle / error home state */}
      {(isIdle || hasError) && !isLoading && (
        <RecentAnalyses
          onOpen={(fullName, branch) => void handleOpenRecent(fullName, branch)}
          refreshKey={`${isComplete}-${isIdle}-${result?.metadata?.fullName || ""}`}
        />
      )}

      {isComplete && result?.metadata && (
        <AnalyzerResults
          result={result}
          tier={tier}
          isCached={isCached}
          currentBranch={currentBranch || selectedBranch}
          onBranchChange={(b) => void handleBranchChange(b)}
          onRefresh={() => void refresh()}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
