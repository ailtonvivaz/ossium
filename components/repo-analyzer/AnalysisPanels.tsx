"use client";

import OssCard from "@/components/ui/OssCard";
import type {
  CoreFeature,
  KeyConcept,
  KeyFolder,
  Refactor,
  Automation,
  DesignPatternInfo,
} from "@/lib/repo-analyzer/types";
import { getPriorityColor } from "@/lib/repo-analyzer/utils";
import { cn } from "@/lib/utils";
import { Wrench, Zap, Layers, BookOpen, FolderTree, Puzzle } from "lucide-react";
import { TechBadge } from "@/components/repo-analyzer/TechBadge";
import { HowToRun } from "@/components/repo-analyzer/HowToRun";

export function SummaryPanel({
  summary,
  whatItDoes,
  targetAudience,
  techStack,
  howToRun,
}: {
  summary?: string;
  whatItDoes?: string;
  targetAudience?: string;
  techStack?: string[];
  howToRun?: string[];
}) {
  return (
    <div className="space-y-4">
      {summary && (
        <OssCard className="p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-2">Summary</h3>
          <p className="text-sm text-neutral-300 leading-relaxed">{summary}</p>
        </OssCard>
      )}
      {whatItDoes && (
        <OssCard className="p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-2">What it does</h3>
          <p className="text-sm text-neutral-400 leading-relaxed">{whatItDoes}</p>
        </OssCard>
      )}
      {targetAudience && (
        <OssCard className="p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-2">
            Target audience
          </h3>
          <p className="text-sm text-neutral-400 leading-relaxed">
            {targetAudience}
          </p>
        </OssCard>
      )}
      {techStack && techStack.length > 0 && (
        <OssCard className="p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Tech Stack</h3>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {techStack.map((t) => (
              <TechBadge key={t} name={t} />
            ))}
          </div>
        </OssCard>
      )}
      {howToRun && howToRun.length > 0 && <HowToRun steps={howToRun} />}
    </div>
  );
}

export function KeyFoldersPanel({ folders }: { folders: KeyFolder[] }) {
  if (!folders?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <FolderTree className="w-4 h-4 text-yellow-400" />
        <h3 className="text-sm font-semibold text-white">Key Folders</h3>
      </div>
      {folders.map((f) => (
        <OssCard key={f.name} className="p-4">
          <code className="text-xs text-emerald-400 font-mono">{f.name}</code>
          <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
            {f.description}
          </p>
        </OssCard>
      ))}
    </div>
  );
}

export function CoreFeaturesPanel({ features }: { features: CoreFeature[] }) {
  if (!features?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Layers className="w-4 h-4 text-sky-400" />
        <h3 className="text-sm font-semibold text-white">Core Features</h3>
      </div>
      {features.map((f, i) => (
        <OssCard key={`${f.name}-${i}`} className="p-4">
          <h4 className="text-sm font-medium text-white">{f.name}</h4>
          <p className="text-xs text-neutral-400 mt-1">{f.description}</p>
          <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
            {f.implementation}
          </p>
          {f.keyFiles?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {f.keyFiles.map((file) => (
                <code
                  key={file}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400"
                >
                  {file}
                </code>
              ))}
            </div>
          )}
        </OssCard>
      ))}
    </div>
  );
}

export function KeyConceptsPanel({ concepts }: { concepts: KeyConcept[] }) {
  if (!concepts?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-semibold text-white">Key Concepts</h3>
      </div>
      {concepts.map((c, i) => (
        <OssCard key={`${c.name}-${i}`} className="p-4">
          <h4 className="text-sm font-medium text-white">{c.name}</h4>
          <p className="text-xs text-neutral-400 mt-1">{c.description}</p>
          <p className="text-xs text-neutral-500 mt-2">{c.implementation}</p>
        </OssCard>
      ))}
    </div>
  );
}

export function DesignPatternsPanel({
  patterns,
}: {
  patterns: DesignPatternInfo[];
}) {
  if (!patterns?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Puzzle className="w-4 h-4 text-pink-400" />
        <h3 className="text-sm font-semibold text-white">Design Patterns</h3>
      </div>
      {patterns.map((p, i) => (
        <OssCard key={`${p.name}-${i}`} className="p-4">
          <h4 className="text-sm font-medium text-white">{p.name}</h4>
          <p className="text-xs text-neutral-400 mt-1">{p.description}</p>
          {p.files?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {p.files.map((f) => (
                <code
                  key={f}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400"
                >
                  {f}
                </code>
              ))}
            </div>
          )}
        </OssCard>
      ))}
    </div>
  );
}

export function RefactorsPanel({ refactors }: { refactors: Refactor[] }) {
  if (!refactors?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Wrench className="w-4 h-4 text-orange-400" />
        <h3 className="text-sm font-semibold text-white">Refactor Suggestions</h3>
      </div>
      {refactors.map((r) => (
        <OssCard key={r.id} className="p-4">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h4 className="text-sm font-medium text-white">{r.title}</h4>
            <span className="text-[10px] text-neutral-500">{r.category}</span>
            <span
              className={cn(
                "text-[10px] px-1.5 py-0.5 rounded border",
                getPriorityColor(
                  r.impact === "high"
                    ? "high"
                    : r.impact === "medium"
                      ? "medium"
                      : "low",
                ),
              )}
            >
              {r.impact} impact · {r.effort} effort
            </span>
          </div>
          <p className="text-xs text-neutral-400">{r.description}</p>
        </OssCard>
      ))}
    </div>
  );
}

export function AutomationsPanel({
  automations,
  repoFullName,
}: {
  automations: Automation[];
  /** owner/repo for optional "Open GitHub Issue" links */
  repoFullName?: string;
}) {
  if (!automations?.length) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Zap className="w-4 h-4 text-yellow-400" />
        <h3 className="text-sm font-semibold text-white">
          Automation Suggestions
        </h3>
      </div>
      {automations.map((a) => {
        const issueUrl =
          repoFullName && a.type === "issue"
            ? `https://github.com/${repoFullName}/issues/new?title=${encodeURIComponent(a.title)}&body=${encodeURIComponent(a.body || a.description)}`
            : null;
        return (
          <OssCard key={a.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h4 className="text-sm font-medium text-white">{a.title}</h4>
              <span
                className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded border capitalize",
                  getPriorityColor(a.priority),
                )}
              >
                {a.priority}
              </span>
              <span className="text-[10px] text-neutral-500">{a.type}</span>
            </div>
            <p className="text-xs text-neutral-400">{a.description}</p>
            {a.labels && a.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {a.labels.map((l) => (
                  <span
                    key={l}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400"
                  >
                    {l}
                  </span>
                ))}
              </div>
            )}
            {issueUrl && (
              <a
                href={issueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex mt-3 text-xs text-emerald-400 hover:text-emerald-300 hover:underline"
              >
                Create GitHub Issue →
              </a>
            )}
          </OssCard>
        );
      })}
    </div>
  );
}
