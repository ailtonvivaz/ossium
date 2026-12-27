"use client";

import OssCard from "@/components/ui/OssCard";
import type { ScoreMetrics } from "@/lib/repo-analyzer/types";
import {
  getScoreColor,
  getScoreBgColor,
  getScoreLevel,
} from "@/lib/repo-analyzer/utils";
import { cn } from "@/lib/utils";

const CATEGORIES: { key: keyof Omit<ScoreMetrics, "overall">; label: string }[] =
  [
    { key: "codeQuality", label: "Code Quality" },
    { key: "documentation", label: "Documentation" },
    { key: "security", label: "Security" },
    { key: "maintainability", label: "Maintainability" },
    { key: "testCoverage", label: "Test Coverage" },
    { key: "dependencies", label: "Dependencies" },
  ];

function ScoreValue({
  value,
  size = "md",
  className,
}: {
  value: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const numCls =
    size === "lg"
      ? "text-4xl sm:text-5xl font-bold tracking-tight"
      : size === "md"
        ? "text-sm font-semibold"
        : "text-xs font-semibold";
  const denCls =
    size === "lg"
      ? "text-[10px] sm:text-[11px] font-normal text-neutral-500 translate-y-[-1px]"
      : size === "md"
        ? "text-[9px] font-normal text-neutral-500"
        : "text-[8px] font-normal text-neutral-600";

  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-0.5 tabular-nums leading-none",
        className,
      )}
    >
      <span className={cn(numCls, getScoreColor(value))}>{value}</span>
      <span className={denCls}>/100</span>
    </span>
  );
}

export function ScoreCard({ scores }: { scores: ScoreMetrics }) {
  const level = getScoreLevel(scores.overall);

  return (
    <OssCard className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
        <div
          className={cn(
            "flex flex-col items-center justify-center w-[7.5rem] h-[7.5rem] sm:w-32 sm:h-32 rounded-2xl border shrink-0",
            getScoreBgColor(scores.overall),
          )}
        >
          <ScoreValue value={scores.overall} size="lg" />
          <span className="text-[10px] uppercase tracking-wider text-neutral-500 mt-2 font-medium">
            {level}
          </span>
        </div>

        <div className="flex-1 w-full space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Health Score</h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Weighted composite across quality dimensions
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {CATEGORIES.map(({ key, label }) => {
              const value = scores[key];
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex justify-between items-baseline gap-2 text-xs">
                    <span className="text-neutral-400 truncate">{label}</span>
                    <ScoreValue value={value} size="sm" />
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        value >= 80
                          ? "bg-emerald-500"
                          : value >= 60
                            ? "bg-green-500"
                            : value >= 40
                              ? "bg-yellow-500"
                              : "bg-red-500",
                      )}
                      style={{ width: `${Math.min(100, value)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </OssCard>
  );
}
