"use client";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import Select from "@/components/ui/Select";
import { ossCard, ossCardSkeleton } from "@/lib/theme/card-styles";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaPrimaryClassSm,
  ctaSecondaryClassSm,
} from "@/lib/theme/cta-buttons";
import { languageBadgeClass } from "@/lib/theme/language-colors";
import { parseRepoFullName } from "@/lib/github/repo-name";
import type { TimelineDTO, TimelineRepoDTO } from "@/lib/timelines";
import { cn } from "@/lib/utils";

type Issue = {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: Array<{ name: string; color: string }>;
  user: { login: string; avatar_url: string };
  repo_owner: string;
  repo_name: string;
};

const PER_PAGE = 30;

const COMMON_LABELS = [
  { value: "good first issue", label: "Good First Issue" },
  { value: "help wanted", label: "Help Wanted" },
  { value: "bug", label: "Bug" },
  { value: "enhancement", label: "Enhancement" },
  { value: "documentation", label: "Documentation" },
];

function formatDate(dateString: string) {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "unknown";
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export default function TimelineDetailClient({
  timelineId,
}: {
  timelineId: string;
}) {
  const router = useRouter();
  const [timeline, setTimeline] = useState<TimelineDTO | null>(null);
  const [repos, setRepos] = useState<TimelineRepoDTO[]>([]);
  const [maxRepos, setMaxRepos] = useState(7);
  const [metaLoading, setMetaLoading] = useState(true);

  const [issues, setIssues] = useState<Issue[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [label, setLabel] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");

  const [repoInput, setRepoInput] = useState("");
  const [addingRepo, setAddingRepo] = useState(false);
  const [removingRepo, setRemovingRepo] = useState<string | null>(null);

  const fetchSeq = useRef(0);
  const feedTopRef = useRef<HTMLDivElement>(null);

  const loadMeta = useCallback(async () => {
    setMetaLoading(true);
    try {
      const res = await fetch(`/api/timelines/${timelineId}`);
      const data = await res.json();
      if (res.status === 401) {
        router.push("/auth");
        return;
      }
      if (res.status === 404) {
        toast.error("Timeline not found");
        router.push("/home/timelines");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setTimeline(data.timeline);
      setRepos(data.timeline.repos || []);
      if (data.limits?.maxReposPerTimeline) {
        setMaxRepos(data.limits.maxReposPerTimeline);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load timeline");
    } finally {
      setMetaLoading(false);
    }
  }, [timelineId, router]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const repoKey = repos.map((r) => r.repoFullName).sort().join(",");

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalCount / PER_PAGE) || 1),
    [totalCount],
  );
  const safePage = Math.min(page, totalPages);

  /** Fetch a single page of issues (replace, never append). */
  const fetchIssues = useCallback(
    async (pageToLoad: number) => {
      if (repos.length === 0) {
        setIssues([]);
        setTotalCount(0);
        return;
      }
      const seq = ++fetchSeq.current;
      setIssuesLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(pageToLoad),
          per_page: String(PER_PAGE),
        });
        if (label) params.set("label", label);
        if (debouncedQ) params.set("q", debouncedQ);

        const res = await fetch(
          `/api/timelines/${timelineId}/issues?${params}`,
        );
        const data = await res.json();
        if (seq !== fetchSeq.current) return;
        if (!res.ok) throw new Error(data.error || "Failed to load issues");

        setIssues(data.issues || []);
        setTotalCount(
          typeof data.total_count === "number" ? data.total_count : 0,
        );
      } catch (e) {
        if (seq === fetchSeq.current) {
          toast.error(
            e instanceof Error ? e.message : "Failed to load issues",
          );
          setIssues([]);
          setTotalCount(0);
        }
      } finally {
        if (seq === fetchSeq.current) setIssuesLoading(false);
      }
    },
    [timelineId, repos.length, label, debouncedQ],
  );

  // Filters / repo set change → back to page 1
  useEffect(() => {
    setPage(1);
  }, [repoKey, label, debouncedQ, timelineId]);

  // Load the current page
  useEffect(() => {
    if (metaLoading) return;
    void fetchIssues(page);
  }, [metaLoading, page, repoKey, label, debouncedQ, timelineId, fetchIssues]);

  const goToPage = (next: number) => {
    const clamped = Math.max(1, Math.min(next, totalPages));
    if (clamped === page) return;
    setPage(clamped);
    // Keep feed in view when flipping pages
    try {
      feedTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      /* ignore */
    }
  };

  const handleAddRepo = async (e?: FormEvent) => {
    e?.preventDefault();
    const key = parseRepoFullName(repoInput);
    if (!key) {
      toast.error("Use owner/repo (e.g. vercel/next.js)");
      return;
    }
    if (repos.length >= maxRepos) {
      toast.error(`Max ${maxRepos} repositories per timeline`);
      return;
    }
    if (repos.some((r) => r.repoFullName === key)) {
      toast.message("Already in this timeline");
      setRepoInput("");
      return;
    }
    setAddingRepo(true);
    try {
      const res = await fetch(`/api/timelines/${timelineId}/repos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoFullName: key,
          logoUrl: `https://github.com/${key.split("/")[0]}.png`,
          htmlUrl: `https://github.com/${key}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to add repo");
      }
      if (data.repos) {
        setRepos(data.repos);
      } else {
        await loadMeta();
      }
      setRepoInput("");
      toast.success(`Added ${key}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setAddingRepo(false);
    }
  };

  const handleRemoveRepo = async (repoFullName: string) => {
    setRemovingRepo(repoFullName);
    const prev = repos;
    setRepos((r) => r.filter((x) => x.repoFullName !== repoFullName));
    try {
      const res = await fetch(
        `/api/timelines/${timelineId}/repos?repo=${encodeURIComponent(repoFullName)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to remove");
      }
      toast.message(`Removed ${repoFullName}`);
    } catch (err) {
      setRepos(prev);
      toast.error(err instanceof Error ? err.message : "Failed to remove");
    } finally {
      setRemovingRepo(null);
    }
  };

  if (metaLoading) {
    return (
      <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-8 w-48 rounded-md bg-neutral-800/55 animate-pulse" />
          <div className="h-24 rounded-lg bg-neutral-800/40 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={ossCardSkeleton}>
                <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                <div className="h-3 bg-neutral-800/50 rounded w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!timeline) return null;

  return (
    <div className="w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div>
          <Link
            href="/home/timelines"
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-300 transition-colors mb-2 sm:mb-3"
          >
            <ArrowLeft size={14} />
            All timelines
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-medium text-white flex items-center gap-2">
                <Layers className="size-6 sm:size-7 text-violet-400 shrink-0" />
                <span className="truncate">{timeline.name}</span>
              </h1>
              {timeline.description ? (
                <p className="text-xs sm:text-sm text-neutral-400 mt-1.5">
                  {timeline.description}
                </p>
              ) : null}
            </div>
            {totalCount > 0 && repos.length > 0 ? (
              <p className="text-xs text-neutral-500 shrink-0 tabular-nums">
                {totalCount.toLocaleString()} open issue
                {totalCount === 1 ? "" : "s"}
              </p>
            ) : null}
          </div>
        </div>

        {/* Repo manager */}
        <div className={cn(ossCardVariants.panel, "space-y-4")}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-white">Repositories</h2>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {repos.length}/{maxRepos} repos · issues from these repos appear
                below
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleAddRepo(e)}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1 min-w-0">
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="owner/repo  e.g. facebook/react"
                disabled={repos.length >= maxRepos || addingRepo}
                className="w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 disabled:opacity-50"
              />
            </div>
            <button
              type="submit"
              disabled={
                addingRepo ||
                repos.length >= maxRepos ||
                !repoInput.trim()
              }
              className={ctaPrimaryClassSm}
            >
              {addingRepo ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Plus size={14} />
              )}
              Add repo
            </button>
          </form>

          {repos.length === 0 ? (
            <p className="text-xs text-neutral-500 py-2">
              Add repositories (not organizations) to start your issue feed.
              Example:{" "}
              <code className="text-neutral-400">vercel/next.js</code>
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {repos.map((r) => (
                <li
                  key={r.id}
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-[#141516] pl-1.5 pr-1 py-1 text-xs text-neutral-200 max-w-full"
                >
                  <Image
                    src={
                      r.logoUrl ||
                      `https://github.com/${r.repoOwner}.png`
                    }
                    alt=""
                    width={20}
                    height={20}
                    className="rounded size-5 shrink-0"
                    unoptimized
                  />
                  <Link
                    href={`/home/repos/${r.repoOwner}/${r.repoName}`}
                    className="truncate hover:text-violet-300 max-w-[140px] sm:max-w-[200px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {r.repoFullName}
                  </Link>
                  {r.language ? (
                    <span
                      className={cn(
                        "hidden sm:inline text-[10px] px-1.5 py-px rounded",
                        languageBadgeClass(r.language),
                      )}
                    >
                      {r.language}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    title={`Remove ${r.repoFullName}`}
                    disabled={removingRepo === r.repoFullName}
                    onClick={() => void handleRemoveRepo(r.repoFullName)}
                    className="p-1 rounded-full text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    {removingRepo === r.repoFullName ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <X size={12} />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Filters */}
        {repos.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative w-full max-w-md">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter issues in this timeline..."
                className="pl-9 pr-3 py-2 w-full text-sm text-neutral-300 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:ring-offset-0 transition rounded-md border-neutral-800"
              />
            </div>
            <Select
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              options={COMMON_LABELS}
              placeholder="All labels"
            />
          </div>
        )}

        {/* Issues feed */}
        <div ref={feedTopRef} className="scroll-mt-4">
          {repos.length === 0 ? (
            <div
              className={cn(
                ossCardVariants.panel,
                "py-12 text-center text-sm text-neutral-500",
              )}
            >
              Add at least one repository to load open issues.
            </div>
          ) : issuesLoading && issues.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className={ossCardSkeleton}>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-neutral-800/50 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-neutral-800/50 rounded w-3/4" />
                      <div className="h-3 bg-neutral-800/50 rounded w-full" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : issues.length === 0 ? (
            <div
              className={cn(
                ossCardVariants.panel,
                "py-12 text-center space-y-2",
              )}
            >
              <p className="text-sm text-neutral-400">
                No open issues match your filters.
              </p>
              <button
                type="button"
                className={ctaSecondaryClassSm}
                onClick={() => {
                  setQuery("");
                  setLabel("");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={cn(
                  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6",
                  issuesLoading && "opacity-60 pointer-events-none",
                )}
              >
                {issues.map((issue) => {
                  const repoName = `${issue.repo_owner}/${issue.repo_name}`;
                  return (
                    <div
                      key={`${issue.html_url}-${issue.number}`}
                      className={ossCard}
                    >
                      <div className="flex items-start gap-3">
                        {issue.user?.avatar_url ? (
                          <Image
                            src={issue.user.avatar_url}
                            alt=""
                            width={40}
                            height={40}
                            className="rounded-full shrink-0"
                            unoptimized
                          />
                        ) : (
                          <div className="size-10 rounded-full bg-neutral-800 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <Link
                            href={issue.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block group-hover:text-violet-200 transition"
                          >
                            <h3 className="font-medium text-white text-sm md:text-base line-clamp-2 mb-1">
                              {issue.title}
                            </h3>
                          </Link>
                          <div className="flex items-center gap-1.5 text-xs text-neutral-500 flex-wrap">
                            <Link
                              href={`/home/repos/${issue.repo_owner}/${issue.repo_name}`}
                              className="hover:text-violet-300 truncate"
                            >
                              {repoName}
                            </Link>
                            <span className="text-neutral-700">·</span>
                            <span>#{issue.number}</span>
                            <span className="text-neutral-700">·</span>
                            <span>{formatDate(issue.updated_at)}</span>
                          </div>
                        </div>
                      </div>

                      {issue.labels?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {issue.labels.slice(0, 5).map((l) => (
                            <span
                              key={l.name}
                              className="text-[10px] px-1.5 py-0.5 rounded-sm border border-neutral-700/60 text-neutral-300"
                              style={{
                                borderColor: l.color
                                  ? `#${l.color}55`
                                  : undefined,
                                backgroundColor: l.color
                                  ? `#${l.color}18`
                                  : undefined,
                              }}
                            >
                              {l.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-neutral-800/50 text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle size={12} />
                          {issue.comments}
                        </span>
                        <a
                          href={issue.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-violet-300 transition-colors"
                        >
                          GitHub
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination — same pattern as Web3 / Top OSS */}
              {totalCount > 0 ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 py-8">
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 1 || issuesLoading}
                    className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>
                  <span className="text-sm text-neutral-400 tabular-nums flex items-center gap-2">
                    {issuesLoading ? (
                      <Loader2 size={14} className="animate-spin text-neutral-500" />
                    ) : null}
                    Page {safePage} of {totalPages}
                    <span className="text-neutral-600 hidden sm:inline">
                      · {totalCount.toLocaleString("en-US")} issues
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= totalPages || issuesLoading}
                    className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-700/50 bg-neutral-900/50 text-neutral-300 hover:bg-neutral-800/50 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* Delete timeline (footer) */}
        <div className="pt-2 border-t border-neutral-800/40 flex justify-end">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-xs text-neutral-600 hover:text-red-400 transition-colors"
            onClick={() => {
              toast.warning(`Delete “${timeline.name}”?`, {
                description: "This cannot be undone.",
                action: {
                  label: "Delete",
                  onClick: async () => {
                    const res = await fetch(`/api/timelines/${timelineId}`, {
                      method: "DELETE",
                    });
                    if (res.ok) {
                      toast.success("Timeline deleted");
                      router.push("/home/timelines");
                    } else {
                      toast.error("Failed to delete");
                    }
                  },
                },
              });
            }}
          >
            <Trash2 size={12} />
            Delete timeline
          </button>
        </div>
      </div>
    </div>
  );
}
