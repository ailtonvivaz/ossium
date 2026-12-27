"use client";

import { CircleDot } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import type { IssueItem } from "@/lib/repo-detail-types";

export function RepoIssueCard({ issue }: { issue: IssueItem }) {
  return (
    <div className={cn(ossCardVariants.panel, "p-4")}>
      <div className="relative z-[2] space-y-2">
        <a
          href={issue.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-2 min-w-0 group"
        >
          <CircleDot
            size={14}
            className="text-emerald-400/80 mt-0.5 shrink-0"
          />
          <span className="shrink-0 rounded-md border border-neutral-800 bg-white/[0.04] px-1.5 py-0.5 text-[11px] font-mono text-sky-400/90">
            #{issue.number}
          </span>
          <span className="text-sm text-neutral-100 font-medium leading-snug line-clamp-2 group-hover:text-white">
            {issue.title}
          </span>
        </a>
        {issue.body ? (
          <p className="text-xs text-neutral-500 line-clamp-3 pl-6 whitespace-pre-wrap break-words">
            {issue.body}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 pl-6">
          {issue.user.avatar_url ? (
            <Image
              src={issue.user.avatar_url}
              alt=""
              width={18}
              height={18}
              className="size-[18px] rounded-full bg-neutral-900"
              unoptimized
            />
          ) : (
            <span className="size-[18px] rounded-full bg-neutral-800" />
          )}
          <span className="text-neutral-400">{issue.user.login}</span>
          <span>·</span>
          <span>{issue.created_ago}</span>
          <span className="flex-1" />
          {issue.labels[0] ? (
            <span
              className="rounded-full border border-neutral-800 px-2 py-0.5 text-[10px] text-neutral-300"
              style={{ borderColor: `#${issue.labels[0].color}55` }}
            >
              {issue.labels[0].name}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
