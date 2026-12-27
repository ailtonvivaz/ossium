import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { customTimeline, customTimelineRepo } from "@/lib/db/schema";
import { getGithubTokens, markGithubTokenFailure } from "@/lib/github/tokens";
import { getOptimizedCache, setOptimizedCache } from "@/lib/redis";
import { sanitizeInput, validatePagination } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const CACHE_TTL = 60 * 3; // 3 minutes
const EMPTY_TTL = 30;

type SearchItem = {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: Array<{ name: string; color: string }>;
  user: { login: string; avatar_url: string };
  repository_url: string;
  body?: string;
  reactions?: { total_count: number };
};

type TimelineIssue = {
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
  body?: string;
  reactions: number;
};

function parseRepoFromUrl(repositoryUrl: string): {
  owner: string;
  name: string;
} | null {
  // https://api.github.com/repos/owner/repo
  const m = repositoryUrl?.match(/repos\/([^/]+)\/([^/]+)/i);
  if (!m) return null;
  return { owner: m[1], name: m[2] };
}

function normalizeIssue(item: SearchItem): TimelineIssue | null {
  const repo = parseRepoFromUrl(item.repository_url || "");
  if (!repo) {
    // fallback from html_url: https://github.com/owner/repo/issues/N
    const parts = (item.html_url || "").split("/");
    const owner = parts[3];
    const name = parts[4];
    if (!owner || !name) return null;
    return {
      number: item.number,
      title: item.title,
      html_url: item.html_url,
      state: item.state,
      created_at: item.created_at,
      updated_at: item.updated_at,
      comments: item.comments || 0,
      labels: item.labels || [],
      user: item.user || { login: "unknown", avatar_url: "" },
      repo_owner: owner,
      repo_name: name,
      body: item.body,
      reactions: item.reactions?.total_count || 0,
    };
  }
  return {
    number: item.number,
    title: item.title,
    html_url: item.html_url,
    state: item.state,
    created_at: item.created_at,
    updated_at: item.updated_at,
    comments: item.comments || 0,
    labels: item.labels || [],
    user: item.user || { login: "unknown", avatar_url: "" },
    repo_owner: repo.owner,
    repo_name: repo.name,
    body: item.body,
    reactions: item.reactions?.total_count || 0,
  };
}

async function searchPage(
  searchQuery: string,
  page: number,
  perPage: number,
): Promise<{ items: SearchItem[]; total_count: number; ok: boolean }> {
  const token = getGithubTokens();
  if (!token) {
    return { items: [], total_count: 0, ok: false };
  }
  const url =
    `https://api.github.com/search/issues?q=${encodeURIComponent(searchQuery)}` +
    `&sort=updated&order=desc&per_page=${perPage}&page=${page}`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "ossium-App",
      },
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      if (res.status === 403 || res.status === 401) {
        markGithubTokenFailure(token);
      }
      console.warn(
        `[timeline-issues] search failed status=${res.status} page=${page}`,
      );
      return { items: [], total_count: 0, ok: false };
    }
    const data = (await res.json()) as {
      items?: SearchItem[];
      total_count?: number;
    };
    return {
      items: Array.isArray(data.items) ? data.items : [],
      total_count: typeof data.total_count === "number" ? data.total_count : 0,
      ok: true,
    };
  } catch (err) {
    console.warn(
      "[timeline-issues] network error:",
      err instanceof Error ? err.message : err,
    );
    return { items: [], total_count: 0, ok: false };
  }
}

/**
 * GET — open issues from repos in this timeline (custom feed).
 * Query: page, per_page, label, q
 */
export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;
    const { id } = await ctx.params;

    const [timeline] = await db
      .select()
      .from(customTimeline)
      .where(
        and(eq(customTimeline.id, id), eq(customTimeline.userId, userId)),
      )
      .limit(1);
    if (!timeline) {
      return NextResponse.json({ error: "Timeline not found" }, { status: 404 });
    }

    const repos = await db
      .select({
        repoFullName: customTimelineRepo.repoFullName,
      })
      .from(customTimelineRepo)
      .where(eq(customTimelineRepo.timelineId, id))
      .orderBy(asc(customTimelineRepo.sortOrder));

    if (repos.length === 0) {
      return NextResponse.json({
        issues: [],
        total_count: 0,
        total_pages: 1,
        page: 1,
        per_page: 30,
        has_more: false,
        repos: [] as string[],
        message: "Add repositories to this timeline to see issues.",
      });
    }

    const sp = req.nextUrl.searchParams;
    const rawPage = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
    const rawPerPage = Math.max(
      1,
      Math.min(parseInt(sp.get("per_page") || "30", 10) || 30, 50),
    );
    const { sanitizedPage: page, sanitizedPerPage: per_page } =
      validatePagination(rawPage, rawPerPage);
    const label = sanitizeInput(sp.get("label") || "").slice(0, 80);
    const q = sanitizeInput(sp.get("q") || "").slice(0, 120);

    const repoKeys = repos.map((r) => r.repoFullName);
    // Build GitHub search: only these repos (max 7)
    let searchQ = "is:issue is:open archived:false";
    for (const key of repoKeys) {
      searchQ += ` repo:${key}`;
    }
    if (label) searchQ += ` label:"${label}"`;
    if (q) searchQ += ` ${q}`;

    const cacheKey = `timeline-issues:v1:${id}:${page}:${per_page}:${label}:${q}`;
    type Cached = {
      issues: TimelineIssue[];
      total_count: number;
      total_pages: number;
      has_more: boolean;
    };
    const cached = await getOptimizedCache<Cached>(cacheKey);
    if (cached) {
      return NextResponse.json({
        ...cached,
        page,
        per_page,
        repos: repoKeys,
        cached: true,
      });
    }

    const result = await searchPage(searchQ, page, per_page);
    if (!result.ok && result.items.length === 0) {
      return NextResponse.json(
        {
          error: "Failed to fetch issues from GitHub. Try again shortly.",
          issues: [],
          total_count: 0,
          total_pages: 1,
          page,
          per_page,
          has_more: false,
          repos: repoKeys,
        },
        { status: 502 },
      );
    }

    const issues: TimelineIssue[] = [];
    const seen = new Set<string>();
    for (const item of result.items) {
      const issue = normalizeIssue(item);
      if (!issue) continue;
      // Safety: only include repos from this timeline
      const full = `${issue.repo_owner}/${issue.repo_name}`.toLowerCase();
      if (!repoKeys.includes(full)) continue;
      const key = `${full}#${issue.number}`;
      if (seen.has(key)) continue;
      seen.add(key);
      issues.push(issue);
    }

    const total_count = result.total_count;
    // GitHub search caps reported total at 1000 results
    const total_pages = Math.max(1, Math.ceil(total_count / per_page) || 1);
    const has_more = page < total_pages && issues.length > 0;

    const payload: Cached = { issues, total_count, total_pages, has_more };
    await setOptimizedCache(
      cacheKey,
      payload,
      issues.length === 0 ? EMPTY_TTL : CACHE_TTL,
    );

    return NextResponse.json({
      ...payload,
      page,
      per_page,
      repos: repoKeys,
      cached: false,
    });
  } catch (e) {
    console.error("[timeline-issues GET]", e);
    return NextResponse.json(
      { error: "Failed to load timeline issues" },
      { status: 500 },
    );
  }
}
