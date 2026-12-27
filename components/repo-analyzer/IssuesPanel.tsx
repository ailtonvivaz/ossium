"use client";

import { Bug, Lightbulb, FileText, Sparkles, ExternalLink } from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import { getPriorityColor } from "@/lib/repo-analyzer/utils";
import { cn } from "@/lib/utils";
import { ctaSecondaryClass } from "@/lib/theme/cta-buttons";

export interface SuggestedIssue {
  id: string;
  type: "bug" | "feature" | "documentation" | "improvement";
  title: string;
  description: string;
  body: string;
  labels: string[];
  priority: "low" | "medium" | "high" | "critical";
  source: "automation" | "refactor" | "insight" | "custom";
  estimatedEffort?: string;
  affectedFiles?: string[];
}

const typeMeta = {
  bug: { icon: Bug, color: "text-red-400" },
  feature: { icon: Lightbulb, color: "text-sky-400" },
  documentation: { icon: FileText, color: "text-violet-400" },
  improvement: { icon: Sparkles, color: "text-yellow-400" },
};

export function IssuesPanel({
  repoFullName,
  suggestedIssues,
}: {
  repoFullName: string;
  suggestedIssues: SuggestedIssue[];
}) {
  if (!suggestedIssues?.length) {
    return (
      <OssCard className="p-6 text-center text-sm text-neutral-500">
        No suggested issues derived from this analysis.
      </OssCard>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Bug className="w-4 h-4 text-red-400" />
        <h3 className="text-sm font-semibold text-white">Suggested Issues</h3>
        <span className="text-xs text-neutral-500">{suggestedIssues.length}</span>
      </div>
      {suggestedIssues.map((issue) => {
        const meta = typeMeta[issue.type] || typeMeta.improvement;
        const Icon = meta.icon;
        const url = `https://github.com/${repoFullName}/issues/new?title=${encodeURIComponent(issue.title)}&body=${encodeURIComponent(issue.body)}`;
        return (
          <OssCard key={issue.id} className="p-4">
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
                  <h4 className="text-sm font-medium text-white">{issue.title}</h4>
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded border capitalize",
                      getPriorityColor(issue.priority),
                    )}
                  >
                    {issue.priority}
                  </span>
                  <span className="text-[10px] text-neutral-500 capitalize">
                    {issue.type}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {issue.description}
                </p>
                {issue.affectedFiles && issue.affectedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {issue.affectedFiles.slice(0, 4).map((f) => (
                      <code
                        key={f}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400"
                      >
                        {f}
                      </code>
                    ))}
                  </div>
                )}
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(ctaSecondaryClass, "h-8 text-xs px-3 mt-3 inline-flex")}
                >
                  <ExternalLink className="w-3 h-3" />
                  Create on GitHub
                </a>
              </div>
            </div>
          </OssCard>
        );
      })}
    </div>
  );
}
