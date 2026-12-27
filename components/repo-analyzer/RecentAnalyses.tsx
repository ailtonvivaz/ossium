"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  GitBranch,
  History,
  Star,
  Trash2,
  ExternalLink,
} from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import { analysisStorage } from "@/lib/repo-analyzer/storage";
import type { AnalysisResult } from "@/lib/repo-analyzer/types";
import {
  formatNumber,
  formatDate,
  getScoreColor,
  getScoreBgColor,
} from "@/lib/repo-analyzer/utils";
import { cn } from "@/lib/utils";

export type RecentEntry = {
  repoFullName: string;
  branch?: string;
  data: AnalysisResult;
  timestamp: number;
};

function relativeTime(ts: number): string {
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(new Date(ts).toISOString());
}

interface RecentAnalysesProps {
  onOpen: (repoFullName: string, branch?: string) => void;
  /** Bump to refresh list (e.g. after new analysis) */
  refreshKey?: number | string;
  className?: string;
}

export function RecentAnalyses({
  onOpen,
  refreshKey,
  className,
}: RecentAnalysesProps) {
  const [items, setItems] = useState<RecentEntry[]>([]);
  const [mounted, setMounted] = useState(false);

  const load = useCallback(() => {
    setItems(analysisStorage.getRecent(8));
  }, []);

  useEffect(() => {
    setMounted(true);
    load();
  }, [load, refreshKey]);

  const handleRemove = (e: React.MouseEvent, entry: RecentEntry) => {
    e.stopPropagation();
    analysisStorage.remove(entry.repoFullName, entry.branch);
    load();
  };

  if (!mounted || items.length === 0) return null;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center gap-2">
        <History className="w-4 h-4 text-neutral-400" />
        <h2 className="text-sm font-semibold text-white">Recent analyses</h2>
        <span className="text-[11px] text-neutral-600 ml-auto">
          Stored on this device
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
        {items.map((entry) => {
          const meta = entry.data.metadata;
          const score = entry.data.scores?.overall;
          const avatar = meta?.owner?.avatarUrl;
          const lang = meta?.language;
          const stars = meta?.stars;

          return (
            <OssCard
              key={`${entry.repoFullName}:${entry.branch || ""}`}
              as="button"
              type="button"
              onClick={() => onOpen(entry.repoFullName, entry.branch)}
              className={cn(
                "p-3.5 sm:p-4 text-left w-full group",
                "hover:bg-neutral-900/80 transition-colors",
                "cursor-pointer",
              )}
            >
              <div className="flex items-start gap-3">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt=""
                    className="w-9 h-9 rounded-lg shrink-0 bg-neutral-800"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg shrink-0 bg-neutral-800 flex items-center justify-center text-[10px] text-neutral-500 font-mono">
                    {(entry.repoFullName.split("/")[0] || "?").slice(0, 2)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate group-hover:text-emerald-300 transition-colors">
                        {entry.repoFullName}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-neutral-500">
                        {entry.branch && (
                          <span className="inline-flex items-center gap-1">
                            <GitBranch className="w-3 h-3" />
                            <span className="truncate max-w-[100px]">
                              {entry.branch}
                            </span>
                          </span>
                        )}
                        {lang && <span>{lang}</span>}
                        {typeof stars === "number" && (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="w-3 h-3" />
                            {formatNumber(stars)}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {relativeTime(entry.timestamp)}
                        </span>
                      </div>
                    </div>

                    {typeof score === "number" && (
                      <div
                        className={cn(
                          "shrink-0 flex flex-col items-center justify-center w-11 h-11 rounded-lg border",
                          getScoreBgColor(score),
                        )}
                      >
                        <span
                          className={cn(
                            "text-sm font-bold tabular-nums leading-none",
                            getScoreColor(score),
                          )}
                        >
                          {score}
                        </span>
                        <span className="text-[7px] leading-none text-neutral-600 mt-0.5">
                          /100
                        </span>
                      </div>
                    )}
                  </div>

                  {meta?.description && (
                    <p className="text-[11px] text-neutral-500 mt-1.5 line-clamp-1">
                      {meta.description}
                    </p>
                  )}

                  <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[10px] text-emerald-400/80 font-medium">
                      Open analysis
                    </span>
                    <a
                      href={`https://github.com/${entry.repoFullName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="ml-auto p-1 rounded text-neutral-500 hover:text-white hover:bg-neutral-800"
                      title="View on GitHub"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={(e) => handleRemove(e, entry)}
                      className="p-1 rounded text-neutral-500 hover:text-red-400 hover:bg-neutral-800"
                      title="Remove from recent"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </OssCard>
          );
        })}
      </div>
    </div>
  );
}
