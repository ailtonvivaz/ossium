"use client";

import { useMemo } from "react";
import { Network } from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import type { DependencyNode, DependencyEdge } from "@/lib/repo-analyzer/types";
import { cn } from "@/lib/utils";

const GROUP_COLORS: Record<string, string> = {
  component: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  page: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  api: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  hook: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  lib: "border-pink-500/40 bg-pink-500/10 text-pink-300",
  config: "border-neutral-500/40 bg-neutral-500/10 text-neutral-300",
  context: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  store: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  service: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
  model: "border-lime-500/40 bg-lime-500/10 text-lime-300",
  middleware: "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-300",
  default: "border-neutral-600/40 bg-neutral-800 text-neutral-300",
};

export function DependencyGraph({
  nodes,
  edges,
}: {
  nodes: DependencyNode[];
  edges: DependencyEdge[];
}) {
  const byGroup = useMemo(() => {
    const map = new Map<string, DependencyNode[]>();
    for (const n of nodes) {
      const g = n.group || "default";
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(n);
    }
    return map;
  }, [nodes]);

  if (!nodes?.length) {
    return (
      <OssCard className="p-6 text-center text-sm text-neutral-500">
        No dependency graph available.
      </OssCard>
    );
  }

  return (
    <OssCard className="p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Network className="w-4 h-4 text-indigo-400" />
        <h3 className="text-sm font-semibold text-white">Dependency Map</h3>
        <span className="text-xs text-neutral-500">
          {nodes.length} nodes · {edges?.length || 0} edges
        </span>
      </div>

      <div className="space-y-3">
        {Array.from(byGroup.entries()).map(([group, groupNodes]) => (
          <div key={group}>
            <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-1.5">
              {group}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {groupNodes.map((n) => (
                <div
                  key={n.id}
                  title={n.description || n.label}
                  className={cn(
                    "text-xs px-2.5 py-1.5 rounded-md border",
                    GROUP_COLORS[group.toLowerCase()] || GROUP_COLORS.default,
                  )}
                >
                  {n.label}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {edges && edges.length > 0 && (
        <div className="border-t border-neutral-800 pt-3">
          <div className="text-[10px] uppercase tracking-wider text-neutral-500 mb-2">
            Connections
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1 scrollbar-custom">
            {edges.slice(0, 40).map((e, i) => {
              const from = nodes.find((n) => n.id === e.from)?.label || e.from;
              const to = nodes.find((n) => n.id === e.to)?.label || e.to;
              return (
                <div
                  key={`${e.from}-${e.to}-${i}`}
                  className="text-xs text-neutral-400 font-mono"
                >
                  <span className="text-neutral-300">{from}</span>
                  <span className="text-neutral-600 mx-1.5">
                    {e.label ? `—${e.label}→` : "→"}
                  </span>
                  <span className="text-neutral-300">{to}</span>
                </div>
              );
            })}
            {edges.length > 40 && (
              <p className="text-[10px] text-neutral-600">
                +{edges.length - 40} more
              </p>
            )}
          </div>
        </div>
      )}
    </OssCard>
  );
}
