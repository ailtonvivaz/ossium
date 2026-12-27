"use client";

import { useMemo } from "react";
import {
  Monitor,
  Server,
  Database,
  Cloud,
  Cog,
  Globe,
  Layers,
} from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import type { ArchitectureComponent } from "@/lib/repo-analyzer/types";
import { cn } from "@/lib/utils";
import { TechBadge } from "@/components/repo-analyzer/TechBadge";

const typeConfig: Record<
  string,
  { icon: typeof Monitor; label: string; color: string }
> = {
  frontend: { icon: Monitor, label: "Frontend", color: "text-sky-400 border-sky-500/30 bg-sky-500/10" },
  backend: { icon: Server, label: "Backend", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" },
  database: { icon: Database, label: "Database", color: "text-violet-400 border-violet-500/30 bg-violet-500/10" },
  service: { icon: Cog, label: "Service", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
  external: { icon: Cloud, label: "External", color: "text-neutral-400 border-neutral-500/30 bg-neutral-500/10" },
  middleware: { icon: Globe, label: "Middleware", color: "text-pink-400 border-pink-500/30 bg-pink-500/10" },
};

const layerOrder = [
  "frontend",
  "middleware",
  "backend",
  "service",
  "database",
  "external",
];

export function ArchitecturePanel({
  components,
}: {
  components: ArchitectureComponent[];
}) {
  const grouped = useMemo(() => {
    const groups: Record<string, ArchitectureComponent[]> = {};
    layerOrder.forEach((t) => {
      groups[t] = [];
    });
    for (const c of components) {
      const key = layerOrder.includes(c.type) ? c.type : "service";
      groups[key].push(c);
    }
    return groups;
  }, [components]);

  const active = layerOrder.filter((l) => grouped[l]?.length > 0);

  if (!components?.length) {
    return (
      <OssCard className="p-6 text-center text-sm text-neutral-500">
        No architecture data available for this repository.
      </OssCard>
    );
  }

  return (
    <OssCard className="p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Layers className="w-4 h-4 text-sky-400" />
        <h3 className="text-sm font-semibold text-white">System Architecture</h3>
      </div>

      <div className="space-y-4">
        {active.map((layer) => {
          const cfg = typeConfig[layer] || typeConfig.service;
          const Icon = cfg.icon;
          return (
            <div key={layer}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className={cn("w-3.5 h-3.5", cfg.color.split(" ")[0])} />
                <span className="text-xs font-medium text-neutral-400 uppercase tracking-wider">
                  {cfg.label}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {grouped[layer].map((comp) => (
                  <div
                    key={comp.id}
                    className={cn(
                      "rounded-lg border p-3",
                      cfg.color,
                    )}
                  >
                    <div className="text-sm font-medium text-white">
                      {comp.name}
                    </div>
                    <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                      {comp.description}
                    </p>
                    {comp.technologies?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {comp.technologies.slice(0, 5).map((t) => (
                          <TechBadge key={t} name={t} size="sm" />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </OssCard>
  );
}
