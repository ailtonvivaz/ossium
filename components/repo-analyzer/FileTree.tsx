"use client";

import { useState, useMemo } from "react";
import { ChevronRight, ChevronDown, File, Folder, FolderOpen } from "lucide-react";
import OssCard from "@/components/ui/OssCard";
import type { FileNode, FileStats } from "@/lib/repo-analyzer/types";
import { formatBytes } from "@/lib/repo-analyzer/utils";
import { cn } from "@/lib/utils";
import { TechBadge } from "@/components/repo-analyzer/TechBadge";
import { getTechBadgeClass } from "@/lib/repo-analyzer/tech-colors";

function TreeNode({
  node,
  depth = 0,
}: {
  node: FileNode;
  depth?: number;
}) {
  const [open, setOpen] = useState(depth < 2);
  const isDir = node.type === "directory";

  return (
    <div>
      <button
        type="button"
        onClick={() => isDir && setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-1.5 w-full text-left py-0.5 px-1 rounded text-xs hover:bg-neutral-800/60 transition-colors",
          !isDir && "cursor-default",
        )}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        {isDir ? (
          open ? (
            <ChevronDown className="w-3 h-3 text-neutral-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 text-neutral-500 shrink-0" />
          )
        ) : (
          <span className="w-3 shrink-0" />
        )}
        {isDir ? (
          open ? (
            <FolderOpen className="w-3.5 h-3.5 text-yellow-500/80 shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-yellow-500/60 shrink-0" />
          )
        ) : (
          <File className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
        )}
        <span className="truncate text-neutral-300">{node.name}</span>
        {node.language && !isDir && (
          <span
            className={cn(
              "ml-auto text-[9px] shrink-0 px-1.5 py-0.5 rounded border font-medium",
              getTechBadgeClass(node.language),
            )}
          >
            {node.language}
          </span>
        )}
        {node.size != null && !isDir && (
          <span className="text-[10px] text-neutral-600 shrink-0">
            {formatBytes(node.size)}
          </span>
        )}
      </button>
      {isDir && open && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNode key={child.path} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree({
  tree,
  stats,
}: {
  tree: FileNode[];
  stats?: FileStats;
}) {
  const topLanguages = useMemo(() => {
    if (!stats?.languages) return [];
    return Object.entries(stats.languages)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [stats]);

  return (
    <OssCard className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-white">File Tree</h3>
        {stats && (
          <span className="text-xs text-neutral-500">
            {stats.totalFiles} files · {stats.totalDirectories} dirs
          </span>
        )}
      </div>

      {topLanguages.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {topLanguages.map(([lang, count]) => (
            <TechBadge key={lang} name={lang} size="sm" suffix={count} />
          ))}
        </div>
      )}

      <div className="max-h-80 overflow-y-auto scrollbar-custom rounded-md border border-neutral-800/60 bg-[#0E0F10]/50 p-2">
        {tree.length === 0 ? (
          <p className="text-xs text-neutral-500 p-2">No files to display</p>
        ) : (
          tree.map((node) => <TreeNode key={node.path} node={node} />)
        )}
      </div>
    </OssCard>
  );
}
