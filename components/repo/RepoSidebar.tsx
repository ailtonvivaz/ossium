"use client";

import {
  CircleDot,
  Clock,
  Code2,
  GitCommit,
  GitFork,
  GitPullRequest,
  Globe,
  HeartPulse,
  Layers,
  Link2,
  Package,
  Star,
  Users,
} from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  languageBadgeClass,
  topicBadgeClass,
} from "@/lib/theme/language-colors";
import {
  formatDateShort,
  formatDiskSize,
  formatRepoCount,
  type ContributorItem,
  type RepoDetail,
} from "@/lib/repo-detail-types";

function SidebarBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={cn(ossCardVariants.panel, "p-4")}>
      <div className="relative z-[2] space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="inline-flex items-center gap-1.5 text-neutral-400 min-w-0">
        <span className="text-neutral-600 shrink-0">{icon}</span>
        {label}
      </span>
      <span className="text-neutral-200 tabular-nums shrink-0">{value}</span>
    </div>
  );
}

export function RepoSidebar({
  data,
  contribs,
  contribsHasMore,
  contribsTotal,
  issuesTotal,
}: {
  data: RepoDetail;
  contribs: ContributorItem[];
  contribsHasMore: boolean;
  /** Stable total from API (not loaded-page length). */
  contribsTotal?: number | null;
  issuesTotal: number;
}) {
  const contributorsLabel =
    contribsTotal != null
      ? formatRepoCount(contribsTotal)
      : contribsHasMore
        ? `${formatRepoCount(contribs.length)}+`
        : formatRepoCount(contribs.length);

  return (
    <aside className="w-full lg:w-[30%] lg:max-w-sm shrink-0 space-y-4">
      <SidebarBlock title="Statistics">
        <StatRow
          icon={<Star size={13} />}
          label="Stars"
          value={formatRepoCount(data.stargazers_count)}
        />
        <StatRow
          icon={<GitFork size={13} />}
          label="Forks"
          value={formatRepoCount(data.forks_count)}
        />
        <StatRow
          icon={<Users size={13} />}
          label="Watchers"
          value={formatRepoCount(
            data.analytics?.subscribers_count ?? data.watchers_count,
          )}
        />
        <StatRow
          icon={<Users size={13} />}
          label="Contributors"
          value={contributorsLabel}
        />
        <StatRow
          icon={<CircleDot size={13} />}
          label="Open issues"
          value={formatRepoCount(
            data.analytics?.open_issues ??
              (issuesTotal || data.open_issues_count),
          )}
        />
        <StatRow
          icon={<GitPullRequest size={13} />}
          label="Open PRs"
          value={formatRepoCount(
            data.analytics?.open_prs ?? data.open_prs_count,
          )}
        />
        <StatRow
          icon={<GitCommit size={13} />}
          label="Commits"
          value={
            data.analytics?.total_commits != null
              ? formatRepoCount(data.analytics.total_commits)
              : "—"
          }
        />
        <StatRow
          icon={<Package size={13} />}
          label="Releases"
          value={
            data.analytics?.releases_count != null
              ? formatRepoCount(data.analytics.releases_count)
              : "—"
          }
        />
        <StatRow
          icon={<Layers size={13} />}
          label="Size"
          value={formatDiskSize(
            data.analytics?.disk_usage_kb ?? data.analytics?.size_kb,
          )}
        />
        <StatRow
          icon={<Clock size={13} />}
          label="Last commit"
          value={data.last_commit_ago}
        />
        {data.analytics?.created_at ? (
          <StatRow
            icon={<Clock size={13} />}
            label="Created"
            value={formatDateShort(data.analytics.created_at)}
          />
        ) : null}
        {data.analytics?.insights ? (
          <StatRow
            icon={<HeartPulse size={13} />}
            label="Health"
            value={`${data.analytics.insights.health_score} · ${data.analytics.insights.health_label}`}
          />
        ) : null}
      </SidebarBlock>

      <SidebarBlock title="Technical Stack">
        <div className="flex flex-wrap gap-1.5">
          {(data.languages.length
            ? data.languages.slice(0, 8)
            : data.language
              ? [{ name: data.language, bytes: 0 }]
              : []
          ).map((l) => (
            <span
              key={l.name}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold capitalize transition-all",
                languageBadgeClass(l.name),
              )}
            >
              <Code2 size={10} className="opacity-70" />
              {l.name}
            </span>
          ))}
          {data.languages.length === 0 && !data.language ? (
            <span className="text-xs text-neutral-600">Not available</span>
          ) : null}
        </div>
      </SidebarBlock>

      <SidebarBlock title="Categories">
        <div className="flex flex-wrap gap-1.5">
          {data.topics.length > 0 ? (
            data.topics.slice(0, 10).map((t) => (
              <span
                key={t}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-all",
                  topicBadgeClass(t),
                )}
              >
                {t}
              </span>
            ))
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium",
                topicBadgeClass("open-source"),
              )}
            >
              <Layers size={10} className="opacity-70" />
              Open Source Tools
            </span>
          )}
        </div>
      </SidebarBlock>

      <SidebarBlock title="Contributors">
        {contribs.length === 0 ? (
          <p className="text-xs text-neutral-600">No data</p>
        ) : (
          <>
            <div className="flex -space-x-2 mb-2">
              {contribs.slice(0, 6).map((c) =>
                c.avatar_url ? (
                  <Image
                    key={c.login}
                    src={c.avatar_url}
                    alt={c.login}
                    width={28}
                    height={28}
                    className="size-7 rounded-full border-2 border-[#0E0F10] bg-neutral-900"
                    unoptimized
                  />
                ) : (
                  <span
                    key={c.login}
                    className="size-7 rounded-full border-2 border-[#0E0F10] bg-neutral-800"
                  />
                ),
              )}
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              {contribs
                .slice(0, 2)
                .map((c) => c.login)
                .join(", ")}
              {contribs.length > 2 || contribsHasMore
                ? ` & ${contribsHasMore ? "more" : `${contribs.length - 2} more`}`
                : ""}
            </p>
          </>
        )}
      </SidebarBlock>

      <SidebarBlock title="External Links">
        <div className="flex flex-col gap-2">
          <a
            href={data.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-white/[0.03] px-3 py-2 text-xs text-neutral-300 hover:bg-white/[0.06] transition-colors"
          >
            <Link2 size={12} className="text-neutral-500 shrink-0" />
            <span className="truncate">github.com/{data.full_name}</span>
          </a>
          {data.homepage ? (
            <a
              href={
                data.homepage.startsWith("http")
                  ? data.homepage
                  : `https://${data.homepage}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-white/[0.03] px-3 py-2 text-xs text-neutral-300 hover:bg-white/[0.06] transition-colors"
            >
              <Globe size={12} className="text-neutral-500 shrink-0" />
              <span className="truncate">{data.homepage}</span>
            </a>
          ) : null}
        </div>
      </SidebarBlock>
    </aside>
  );
}
