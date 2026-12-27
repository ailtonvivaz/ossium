"use client";

import { Github } from "@/components/brand-icons";
import { AlertCircle, GitBranch, Loader2, Search } from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import { ctaPrimaryClass, ctaSecondaryClass } from "@/lib/theme/cta-buttons";
import { cn } from "@/lib/utils";
import type { BranchInfo } from "@/lib/repo-analyzer/types";
import type { StreamingAnalysis } from "@/lib/repo-analyzer/types";
import { ScanLoader } from "@/components/repo-analyzer/ScanLoader";

interface AnalyzerInputProps {
  url: string;
  onUrlChange: (url: string) => void;
  onUrlBlur: () => void;
  branches: BranchInfo[];
  selectedBranch: string;
  onBranchChange: (branch: string) => void;
  loadingBranches: boolean;
  isLoading: boolean;
  hasError: boolean;
  showForm: boolean;
  status: StreamingAnalysis;
  onSubmit: (e?: React.FormEvent) => void;
}

export function AnalyzerInput({
  url,
  onUrlChange,
  onUrlBlur,
  branches,
  selectedBranch,
  onBranchChange,
  loadingBranches,
  isLoading,
  hasError,
  showForm,
  status,
  onSubmit,
}: AnalyzerInputProps) {
  return (
    <>
      {showForm && (
        <OssCard className="p-4 sm:p-6" as="form" onSubmit={onSubmit}>
          <label className="block text-xs font-medium text-neutral-400 mb-2">
            GitHub repository URL
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
              <input
                type="text"
                value={url}
                onChange={(e) => onUrlChange(e.target.value)}
                onBlur={onUrlBlur}
                placeholder="https://github.com/owner/repo or owner/repo"
                className="w-full h-10 pl-10 pr-3 rounded-md bg-neutral-900/80 border border-neutral-700/50 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-0"
                disabled={isLoading}
              />
            </div>
            <div className="flex gap-2">
              <div className="relative min-w-[140px]">
                <GitBranch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-500" />
                <select
                  value={selectedBranch}
                  onChange={(e) => onBranchChange(e.target.value)}
                  disabled={loadingBranches || branches.length === 0}
                  className="w-full h-10 pl-8 pr-3 rounded-md bg-neutral-900/80 border border-neutral-700/50 text-sm text-white appearance-none focus:outline-none focus:border-neutral-600 focus:ring-0 disabled:opacity-50"
                >
                  {branches.length === 0 ? (
                    <option value="">
                      {loadingBranches ? "Loading…" : "Branch"}
                    </option>
                  ) : (
                    branches.map((b) => (
                      <option key={b.name} value={b.name}>
                        {b.name}
                        {b.isDefault ? " (default)" : ""}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="submit"
                disabled={isLoading || !url.trim()}
                className={cn(ctaPrimaryClass, "h-10 shrink-0")}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                Analyze
              </button>
            </div>
          </div>
          <p className="text-[11px] text-neutral-600 mt-2">
            Public repos only. Analysis is privacy-first — code is never stored
            permanently.
          </p>
        </OssCard>
      )}

      {isLoading && (
        <OssCard className="p-6 sm:p-10">
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="py-2 min-h-[3.5rem] flex items-center justify-center">
              <ScanLoader label="Scanning" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">
                {status.currentStep || "Analyzing repository…"}
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                This usually takes 15–40 seconds
              </p>
            </div>
            <div className="w-full max-w-md h-2 rounded-full bg-neutral-800 overflow-hidden">
              <div
                className="h-full bg-[#006239] transition-all duration-300 rounded-full"
                style={{ width: `${status.progress}%` }}
              />
            </div>
            <span className="text-xs text-neutral-500 tabular-nums">
              {Math.round(status.progress)}%
            </span>
          </div>
        </OssCard>
      )}

      {hasError && (
        <OssCard className="p-5 border-red-500/20">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-white">Analysis failed</h3>
              <p className="text-sm text-neutral-400 mt-1">
                {status.error || "Something went wrong"}
              </p>
              <button
                type="button"
                onClick={() => onSubmit()}
                className={cn(ctaSecondaryClass, "mt-3 h-9 text-xs")}
              >
                Try again
              </button>
            </div>
          </div>
        </OssCard>
      )}
    </>
  );
}
