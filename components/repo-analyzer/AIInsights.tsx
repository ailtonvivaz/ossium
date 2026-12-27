"use client";

import {
  AlertTriangle,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import type { AIInsight } from "@/lib/repo-analyzer/types";
import { getPriorityColor } from "@/lib/repo-analyzer/utils";
import { cn } from "@/lib/utils";

const TYPE_META: Record<
  AIInsight["type"],
  { icon: typeof ThumbsUp; label: string; color: string }
> = {
  strength: {
    icon: ThumbsUp,
    label: "Strength",
    color: "text-emerald-400",
  },
  weakness: {
    icon: AlertTriangle,
    label: "Weakness",
    color: "text-orange-400",
  },
  suggestion: {
    icon: Lightbulb,
    label: "Suggestion",
    color: "text-sky-400",
  },
  warning: {
    icon: ShieldAlert,
    label: "Warning",
    color: "text-red-400",
  },
};

export function AIInsights({ insights }: { insights: AIInsight[] }) {
  if (!insights?.length) {
    return (
      <OssCard className="p-6 text-center text-sm text-neutral-500">
        No insights available for this analysis.
      </OssCard>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="w-4 h-4 text-emerald-400" />
        <h3 className="text-sm font-semibold text-white">AI Insights</h3>
        <span className="text-xs text-neutral-500">{insights.length}</span>
      </div>
      {insights.map((insight, i) => {
        const meta = TYPE_META[insight.type] || TYPE_META.suggestion;
        const Icon = meta.icon;
        return (
          <OssCard key={`${insight.title}-${i}`} className="p-4">
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-neutral-800/80",
                  meta.color,
                )}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h4 className="text-sm font-medium text-white">
                    {insight.title}
                  </h4>
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded border capitalize",
                      getPriorityColor(insight.priority),
                    )}
                  >
                    {insight.priority}
                  </span>
                  <span className="text-[10px] text-neutral-500">
                    {insight.category}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {insight.description}
                </p>
                {insight.affectedFiles && insight.affectedFiles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {insight.affectedFiles.slice(0, 5).map((f) => (
                      <code
                        key={f}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400"
                      >
                        {f}
                      </code>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </OssCard>
        );
      })}
    </div>
  );
}
