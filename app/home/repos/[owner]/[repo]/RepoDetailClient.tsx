"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Code2,
  GitPullRequest,
  Loader2,
  Scale,
  Star,
  Tag,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { ExpandableDoc } from "@/components/repo/ExpandableDoc";
import ReadmeBody from "@/components/repo/ReadmeBody";
import { RepoAnalyticsView } from "@/components/repo/RepoAnalytics";
import { RepoIssueCard } from "@/components/repo/RepoIssueCard";
import { RepoSidebar } from "@/components/repo/RepoSidebar";
import { usePaginatedResource } from "@/lib/hooks/usePaginatedResource";
import { useRepoBookmarks } from "@/lib/hooks/useRepoBookmarks";
import { getHomeReturnUrl } from "@/lib/home-state";
import {
  coerceRepoDetail,
  formatRepoCount,
  type ContributorItem,
  type IssueItem,
  type PrItem,
  type RepoDetail,
} from "@/lib/repo-detail-types";
import { cn } from "@/lib/utils";
import { languageBadgeClass } from "@/lib/theme/language-colors";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaIconClass,
  ctaPrimaryClassSm,
  ctaPrimaryStyle,
  ctaSecondaryClassSm,
  ctaSecondaryStyle,
} from "@/lib/theme/cta-buttons";
import { adminMeta } from "@/lib/theme/admin-ui";

/**
 * Prefer browser history back when the previous entry is Top OSS (preserves
 * scroll + filters already in the history URL). Fall back to the last stored
 * /home?… URL so deep-links still land on the filtered list.
 */
function BackToTopOss({
  className,
  style,
  label = "Top OSS",
}: {
  className?: string;
  style?: CSSProperties;
  label?: string;
}) {
  const router = useRouter();
  const [href, setHref] = useState("/home");

  useEffect(() => {
    setHref(getHomeReturnUrl());
  }, []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Same-tab history back when we came from /home (filters live in that entry)
    try {
      if (typeof document !== "undefined" && document.referrer) {
        const ref = new URL(document.referrer);
        if (
          ref.origin === window.location.origin &&
          (ref.pathname === "/home" || ref.pathname === "/home/")
        ) {
          e.preventDefault();
          router.back();
          return;
        }
      }
    } catch {
      /* fall through to href */
    }
    // Link default navigates to stored /home?q=…&page=…
  };

  return (
    <Link href={href} onClick={onClick} className={className} style={style}>
      <ArrowLeft size={14} />
      {label}
    </Link>
  );
}

type TabId =
  | "overview"
  | "analytics"
  | "contributing"
  | "issues"
  | "prs"
  | "contributors";

const PER_PAGE = 10;

export default function RepoDetailClient({
  owner,
  repo,
}: {
  owner: string;
  repo: string;
}) {
  const fullName = `${owner}/${repo}`;
  const resourceBase = `/api/oss-repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const {
    isBookmarked,
    toggle: toggleBookmarkHook,
    isLoggedIn: bookmarkLoggedIn,
  } = useRepoBookmarks();
  const bookmarked = isBookmarked(fullName);

  const [data, setData] = useState<RepoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("overview");
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  const issues = usePaginatedResource<IssueItem, number>({
    baseUrl: resourceBase,
    resource: "issues",
    perPage: PER_PAGE,
    getKey: (i) => i.number,
  });
  const prs = usePaginatedResource<PrItem, number>({
    baseUrl: resourceBase,
    resource: "prs",
    perPage: PER_PAGE,
    getKey: (p) => p.number,
  });
  const contribs = usePaginatedResource<ContributorItem, string>({
    baseUrl: resourceBase,
    resource: "contributors",
    perPage: PER_PAGE,
    getKey: (c) => c.login,
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(resourceBase)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load");
        if (cancelled) return;
        const detail = coerceRepoDetail(json);
        setData(detail);
        issues.reset(detail.issues);
        prs.reset({
          ...detail.prs,
          total_count: detail.prs.total_count ?? detail.open_prs_count,
        });
        contribs.reset({
          ...detail.contributors,
          total_count:
            typeof detail.contributors.total_count === "number"
              ? detail.contributors.total_count
              : typeof detail.contributors.count === "number"
                ? detail.contributors.count
                : null,
        });
      })
      .catch((e) => {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only on owner/repo change
  }, [owner, repo, resourceBase]);

  const toggleBookmark = useCallback(async () => {
    if (bookmarkBusy) return;
    setBookmarkBusy(true);
    try {
      const result = await toggleBookmarkHook(fullName, {
        description: data?.description,
        language: data?.language,
        stargazersCount: data?.stargazers_count,
        logoUrl: data?.catalog?.logo || data?.owner.avatar_url,
        htmlUrl: data?.html_url,
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.bookmarked) {
        toast.success(
          bookmarkLoggedIn
            ? "Bookmarked — saved to your account"
            : "Bookmarked on this device (sign in to sync)",
        );
      } else {
        toast.message("Removed bookmark");
      }
    } finally {
      setBookmarkBusy(false);
    }
  }, [bookmarkBusy, toggleBookmarkHook, fullName, data, bookmarkLoggedIn]);

  const loadMore = useCallback(
    async (kind: "issues" | "prs" | "contributors") => {
      const r =
        kind === "issues" ? issues : kind === "prs" ? prs : contribs;
      const result = await r.loadMore();
      if (result.error) toast.error(result.error);
    },
    [issues, prs, contribs],
  );

  const issuesTotal =
    issues.total ?? data?.open_issues_count ?? issues.items.length;
  const prsTotal = prs.total ?? data?.open_prs_count ?? prs.items.length;
  // Stable total from API — never use loaded items.length (grows with load-more)
  const contribsTotal =
    contribs.total ??
    (typeof data?.contributors?.total_count === "number"
      ? data.contributors.total_count
      : typeof data?.contributors?.count === "number"
        ? data.contributors.count
        : null);

  const tabs: { id: TabId; label: string; count?: number }[] = useMemo(() => {
    if (!data) {
      return [
        { id: "overview", label: "Overview" },
        { id: "analytics", label: "Analytics" },
        { id: "contributing", label: "Contributing" },
        { id: "issues", label: "Open Issues" },
        { id: "prs", label: "Pull Requests" },
        { id: "contributors", label: "Contributors" },
      ];
    }
    return [
      { id: "overview", label: "Overview" },
      { id: "analytics", label: "Analytics" },
      { id: "contributing", label: "Contributing" },
      { id: "issues", label: "Open Issues", count: issuesTotal },
      { id: "prs", label: "Pull Requests", count: prsTotal },
      {
        id: "contributors",
        label: "Contributors",
        count: contribsTotal ?? undefined,
      },
    ];
  }, [data, issuesTotal, prsTotal, contribsTotal]);

  if (loading) {
    return (
      <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl animate-pulse space-y-4">
          <div className="h-4 w-28 rounded bg-white/5" />
          <div className="flex gap-3">
            <div className="size-12 rounded-lg bg-white/5" />
            <div className="flex-1 space-y-2">
              <div className="h-7 w-56 rounded bg-white/5" />
              <div className="h-4 w-80 max-w-full rounded bg-white/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-lg text-center py-16 space-y-4">
          <p className="text-white font-medium">Could not load repository</p>
          <p className={adminMeta}>{error || "Unknown error"}</p>
          <BackToTopOss
            className={ctaSecondaryClassSm}
            style={ctaSecondaryStyle}
            label="Back to Top OSS"
          />
        </div>
      </div>
    );
  }

  const logoSrc =
    data.catalog?.logo ||
    data.owner.avatar_url ||
    `https://github.com/${data.owner.login}.png`;

  return (
    <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <BackToTopOss className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-300 transition-colors mb-5" />

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          <div className="flex-1 min-w-0 lg:w-[70%] space-y-5">
            <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-start sm:justify-between">
              {/* Fixed square logo — same visual height as title + 2-line desc */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative size-12 sm:size-14 shrink-0 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">
                  <Image
                    src={logoSrc}
                    alt=""
                    fill
                    className="object-cover"
                    unoptimized
                    sizes="56px"
                  />
                </div>
                <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5 sm:gap-1">
                  <h1 className="text-lg sm:text-xl md:text-2xl font-semibold text-white truncate leading-tight">
                    {data.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-400 line-clamp-2 leading-relaxed">
                    {data.description || `${data.full_name} on GitHub`}
                  </p>
                  <p className="text-[11px] sm:text-xs text-neutral-600 truncate">
                    {data.full_name}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:pt-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleBookmark}
                  className={ctaIconClass}
                  style={ctaSecondaryStyle}
                  aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
                  title={bookmarked ? "Remove bookmark" : "Bookmark"}
                >
                  <Bookmark
                    size={15}
                    className={bookmarked ? "fill-current text-sky-400" : ""}
                  />
                </button>
                <Link
                  href={`/home/claim?repo=${encodeURIComponent(data.full_name)}`}
                  className={cn(
                    ctaSecondaryClassSm,
                    "flex-1 sm:flex-none justify-center min-w-[7.5rem]",
                  )}
                  style={ctaSecondaryStyle}
                >
                  Claim Project
                </Link>
                <a
                  href={data.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    ctaPrimaryClassSm,
                    "gap-1.5 flex-1 sm:flex-none justify-center min-w-[7.5rem]",
                  )}
                  style={ctaPrimaryStyle}
                >
                  View Repository
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </div>

            <div
              className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:thin]"
              role="tablist"
            >
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-xs font-medium transition-colors",
                      active
                        ? "bg-[#E5E5E5] text-black"
                        : "bg-[#242424] text-neutral-300 hover:bg-[#2e2e2e]",
                    )}
                  >
                    {t.label}
                    {typeof t.count === "number" ? (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                          active
                            ? "bg-black/10 text-black/70"
                            : "bg-white/10 text-neutral-400",
                        )}
                      >
                        {formatRepoCount(t.count)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {tab === "overview" && (
              <>
                <div className={cn(ossCardVariants.panel, "p-5 space-y-4")}>
                  <div className="relative z-[2] space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-white">
                        {data.name}
                      </h2>
                      <p className="text-sm text-neutral-400 mt-1">
                        {data.description || "Open source project on GitHub."}
                      </p>
                    </div>
                    <p className="text-sm text-neutral-300 leading-relaxed">
                      {data.description
                        ? `${data.description}${
                            data.language
                              ? ` Built primarily with ${data.language}`
                              : ""
                          }${
                            data.license
                              ? ` and released under ${data.license}.`
                              : "."
                          } Hosted at ${data.full_name} with ${formatRepoCount(
                            data.stargazers_count,
                          )} stars on GitHub.`
                        : `${data.full_name} is an open source repository${
                            data.language ? ` written in ${data.language}` : ""
                          }${
                            data.license
                              ? ` under the ${data.license} license`
                              : ""
                          }. Explore issues, pull requests, and contributors on ossium, or open the full repository on GitHub.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {data.language ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold capitalize",
                            languageBadgeClass(data.language),
                          )}
                        >
                          <Code2 size={11} className="opacity-70" />
                          {data.language}
                        </span>
                      ) : null}
                      {data.license ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-neutral-700/50 bg-neutral-500/10 px-2.5 py-1 text-xs font-medium text-neutral-300">
                          <Scale size={11} className="text-neutral-500" />
                          {data.license}
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/20 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                        <Star size={11} className="opacity-80" />
                        {formatRepoCount(data.stargazers_count)} stars
                      </span>
                      {data.catalog?.company ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/20 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300">
                          <Tag size={11} className="opacity-80" />
                          {data.catalog.company}
                        </span>
                      ) : null}
                    </div>

                    <ExpandableDoc
                      title="README"
                      hasContent={Boolean(
                        data.readme_html || data.readme_markdown,
                      )}
                      empty={
                        <p className={adminMeta}>
                          No README found for this repository.
                        </p>
                      }
                    >
                      <ReadmeBody
                        html={data.readme_html}
                        markdown={data.readme_markdown}
                        owner={data.owner.login}
                        repo={data.name}
                        defaultBranch={data.default_branch}
                      />
                    </ExpandableDoc>
                  </div>
                </div>

                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white inline-flex items-center gap-2">
                      <span
                        className="size-1.5 rounded-full bg-emerald-400/80"
                        aria-hidden
                      />
                      Recent Issues
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab("issues")}
                      className={ctaSecondaryClassSm}
                      style={ctaSecondaryStyle}
                    >
                      View Open Issues
                    </button>
                  </div>
                  {issues.items.length === 0 ? (
                    <div className={cn(ossCardVariants.panel, "p-5")}>
                      <p className={cn(adminMeta, "relative z-[2]")}>
                        No open issues found for this repository.
                      </p>
                    </div>
                  ) : (
                    issues.items
                      .slice(0, 5)
                      .map((issue) => (
                        <RepoIssueCard key={issue.number} issue={issue} />
                      ))
                  )}
                </section>
              </>
            )}

            {tab === "analytics" && (
              data.analytics ? (
                <RepoAnalyticsView data={data} analytics={data.analytics} />
              ) : (
                <div className={cn(ossCardVariants.panel, "p-5")}>
                  <p className={cn(adminMeta, "relative z-[2]")}>
                    Analytics are not available for this repository yet. Try
                    refreshing in a moment.
                  </p>
                </div>
              )
            )}

            {tab === "contributing" && (
              <div className={cn(ossCardVariants.panel, "p-5")}>
                <div className="relative z-[2] space-y-3">
                  <h2 className="text-base font-semibold text-white">
                    Contributing
                    {data.contributing_path ? (
                      <span className="ml-2 text-xs font-normal text-neutral-500">
                        {data.contributing_path}
                      </span>
                    ) : null}
                  </h2>
                  <ExpandableDoc
                    title="CONTRIBUTING"
                    showTitle={false}
                    hasContent={Boolean(data.contributing_markdown)}
                    empty={
                      <div className="space-y-2 text-sm text-neutral-400 leading-relaxed">
                        <p>No CONTRIBUTING.md found in this repository.</p>
                        <p>
                          Typical flow: open an issue, fork the repo, branch
                          from{" "}
                          <code className="text-neutral-300">
                            {data.default_branch}
                          </code>
                          , and submit a pull request.
                        </p>
                      </div>
                    }
                  >
                    <ReadmeBody
                      markdown={data.contributing_markdown}
                      owner={data.owner.login}
                      repo={data.name}
                      defaultBranch={data.default_branch}
                    />
                  </ExpandableDoc>
                </div>
              </div>
            )}

            {tab === "issues" && (
              <ListPanel
                title={`Open issues (${formatRepoCount(issuesTotal)})`}
                empty="No open issues found."
                isEmpty={issues.items.length === 0}
                hasMore={issues.hasMore}
                loadingMore={issues.loadingMore}
                onLoadMore={() => loadMore("issues")}
                loadLabel="Load more issues"
              >
                {issues.items.map((issue) => (
                  <RepoIssueCard key={issue.number} issue={issue} />
                ))}
              </ListPanel>
            )}

            {tab === "prs" && (
              <ListPanel
                title={`Open pull requests (${formatRepoCount(prsTotal)})`}
                empty="No open pull requests found."
                isEmpty={prs.items.length === 0}
                hasMore={prs.hasMore}
                loadingMore={prs.loadingMore}
                onLoadMore={() => loadMore("prs")}
                loadLabel="Load more pull requests"
                icon={
                  <GitPullRequest size={15} className="text-neutral-400" />
                }
              >
                {prs.items.map((pr) => (
                  <PrCard key={pr.number} pr={pr} />
                ))}
              </ListPanel>
            )}

            {tab === "contributors" && (
              <div className={cn(ossCardVariants.panel, "p-5")}>
                <div className="relative z-[2] space-y-4">
                  <h2 className="text-sm font-semibold text-white">
                    Contributors
                    {contribsTotal != null
                      ? ` (${formatRepoCount(contribsTotal)})`
                      : contribs.items.length
                        ? ` (${formatRepoCount(contribs.items.length)}${contribs.hasMore ? "+" : ""})`
                        : ""}
                  </h2>
                  {contribs.items.length === 0 ? (
                    <p className={adminMeta}>No contributor data available.</p>
                  ) : (
                    <ul className="divide-y divide-neutral-800/60">
                      {contribs.items.map((c) => (
                        <li key={c.login}>
                          <a
                            href={c.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 py-2.5 hover:bg-white/[0.02] -mx-1 px-1 rounded-md transition-colors"
                          >
                            {c.avatar_url ? (
                              <Image
                                src={c.avatar_url}
                                alt=""
                                width={32}
                                height={32}
                                className="size-8 rounded-full bg-neutral-900"
                                unoptimized
                              />
                            ) : (
                              <span className="size-8 rounded-full bg-neutral-800" />
                            )}
                            <span className="text-sm text-neutral-200 flex-1 truncate">
                              {c.login}
                            </span>
                            <span className="text-xs text-neutral-500 tabular-nums">
                              {formatRepoCount(c.contributions)} commits
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {contribs.hasMore ? (
                    <LoadMoreButton
                      loading={contribs.loadingMore}
                      onClick={() => loadMore("contributors")}
                      label="Load more contributors"
                    />
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <RepoSidebar
            data={data}
            contribs={contribs.items}
            contribsHasMore={contribs.hasMore}
            contribsTotal={contribsTotal}
            issuesTotal={issuesTotal}
          />
        </div>
      </div>
    </div>
  );
}

function ListPanel({
  title,
  empty,
  isEmpty,
  children,
  hasMore,
  loadingMore,
  onLoadMore,
  loadLabel,
  icon,
}: {
  title: string;
  empty: string;
  isEmpty: boolean;
  children: ReactNode;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  loadLabel: string;
  icon?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
        {icon}
        {title}
      </h2>
      {isEmpty ? (
        <div className={cn(ossCardVariants.panel, "p-5")}>
          <p className={cn(adminMeta, "relative z-[2]")}>{empty}</p>
        </div>
      ) : (
        <>
          {children}
          {hasMore ? (
            <LoadMoreButton
              loading={loadingMore}
              onClick={onLoadMore}
              label={loadLabel}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

function LoadMoreButton({
  loading,
  onClick,
  label,
}: {
  loading: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <div className="flex justify-center pt-1">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className={cn(ctaSecondaryClassSm, "gap-1.5")}
        style={ctaSecondaryStyle}
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : null}
        {label}
      </button>
    </div>
  );
}

function PrCard({ pr }: { pr: PrItem }) {
  return (
    <div className={cn(ossCardVariants.panel, "p-4")}>
      <div className="relative z-[2] space-y-2">
        <a
          href={pr.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-2 min-w-0 group"
        >
          <GitPullRequest
            size={14}
            className="text-violet-400/90 mt-0.5 shrink-0"
          />
          <span className="shrink-0 rounded-md border border-neutral-800 bg-white/[0.04] px-1.5 py-0.5 text-[11px] font-mono text-violet-300/90">
            #{pr.number}
          </span>
          <span className="text-sm text-neutral-100 font-medium leading-snug line-clamp-2 group-hover:text-white">
            {pr.title}
            {pr.draft ? (
              <span className="ml-2 text-[10px] uppercase text-neutral-500">
                draft
              </span>
            ) : null}
          </span>
        </a>
        {pr.body ? (
          <p className="text-xs text-neutral-500 line-clamp-3 pl-6 whitespace-pre-wrap break-words">
            {pr.body}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 pl-6">
          {pr.user.avatar_url ? (
            <Image
              src={pr.user.avatar_url}
              alt=""
              width={18}
              height={18}
              className="size-[18px] rounded-full bg-neutral-900"
              unoptimized
            />
          ) : (
            <span className="size-[18px] rounded-full bg-neutral-800" />
          )}
          <span className="text-neutral-400">{pr.user.login}</span>
          <span>·</span>
          <span>{pr.created_ago}</span>
          <span className="flex-1" />
          {pr.labels[0] ? (
            <span className="rounded-full border border-neutral-800 px-2 py-0.5 text-[10px] text-neutral-300">
              {pr.labels[0].name}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
