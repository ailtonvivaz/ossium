import { markGithubTokenFailure } from "@/lib/github/tokens";

export const CACHE_TTL = 60 * 15;
export const CACHE_PREFIX = "oss:repo:detail:v6:";
export const DEFAULT_PER_PAGE = 10;
export const MAX_PER_PAGE = 20;

export type OSSEntry = {
  logo?: string;
  company?: string;
  repo: string;
  overrideLogo?: "yes" | "no";
};

export type GhIssue = {
  number?: number;
  title?: string;
  html_url?: string;
  body?: string | null;
  user?: { login?: string; avatar_url?: string };
  created_at?: string;
  updated_at?: string;
  labels?: Array<string | { name?: string; color?: string }>;
  state?: string;
  pull_request?: { url?: string };
  comments?: number;
};

export type GhPull = {
  number?: number;
  title?: string;
  html_url?: string;
  body?: string | null;
  user?: { login?: string; avatar_url?: string };
  created_at?: string;
  updated_at?: string;
  draft?: boolean;
  state?: string;
  labels?: Array<string | { name?: string; color?: string }>;
};

export type GhContributor = {
  login?: string;
  avatar_url?: string;
  html_url?: string;
  contributions?: number;
};

export type Resource = "issues" | "prs" | "contributors";

export function ghHeaders(token: string, accept?: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept || "application/vnd.github+json",
    "User-Agent": "ossium-App",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

export function sanitizeSegment(raw: string): string | null {
  const s = decodeURIComponent(raw || "").trim();
  if (!/^[\w.-]+$/.test(s)) return null;
  return s;
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diff = Date.now() - t;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

export function parsePage(raw: string | null, fallback = 1): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), 100);
}

export function parsePerPage(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return DEFAULT_PER_PAGE;
  return Math.min(Math.floor(n), MAX_PER_PAGE);
}

export function hasNextLink(linkHeader: string | null): boolean {
  if (!linkHeader) return false;
  return /rel="next"/i.test(linkHeader);
}

export function parseLastPage(linkHeader: string | null): number | null {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(",")) {
    if (!/rel="last"/i.test(part)) continue;
    const m = part.match(/[?&]page=(\d+)/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n >= 1) return n;
    }
  }
  return null;
}

export function mapLabels(
  labels?: Array<string | { name?: string; color?: string }>,
) {
  return (labels || [])
    .map((l) => {
      if (typeof l === "string") return { name: l, color: "666" };
      return { name: l.name || "", color: l.color || "666" };
    })
    .filter((l) => l.name);
}

export function excerptBody(body: string | null | undefined, max = 240): string | null {
  if (!body) return null;
  const t = body.replace(/\r\n/g, "\n").trim();
  if (!t) return null;
  if (t.length <= max) return t;
  return `${t.slice(0, max).trimEnd()}…`;
}

export function mapIssue(i: GhIssue) {
  return {
    number: i.number ?? 0,
    title: i.title || "",
    html_url: i.html_url || "",
    body: excerptBody(i.body),
    user: {
      login: i.user?.login || "unknown",
      avatar_url: i.user?.avatar_url || null,
    },
    created_at: i.created_at || null,
    updated_at: i.updated_at || null,
    created_ago: relativeTime(i.created_at),
    updated_ago: relativeTime(i.updated_at),
    labels: mapLabels(i.labels),
    comments: i.comments ?? 0,
  };
}

export function mapPull(p: GhPull) {
  return {
    number: p.number ?? 0,
    title: p.title || "",
    html_url: p.html_url || "",
    body: excerptBody(p.body),
    user: {
      login: p.user?.login || "unknown",
      avatar_url: p.user?.avatar_url || null,
    },
    created_at: p.created_at || null,
    updated_at: p.updated_at || null,
    created_ago: relativeTime(p.created_at),
    updated_ago: relativeTime(p.updated_at),
    draft: Boolean(p.draft),
    labels: mapLabels(p.labels),
  };
}

export async function ghFetch(
  token: string,
  url: string,
  accept?: string,
): Promise<Response> {
  return fetch(url, {
    headers: ghHeaders(token, accept),
    cache: "no-store",
  });
}

export async function ghJson<T>(
  token: string,
  url: string,
): Promise<
  | { ok: true; data: T; status: number; headers: Headers }
  | { ok: false; status: number }
> {
  const res = await ghFetch(token, url);
  if (!res.ok) {
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      markGithubTokenFailure(token);
    }
    return { ok: false, status: res.status };
  }
  try {
    return {
      ok: true,
      data: (await res.json()) as T,
      status: res.status,
      headers: res.headers,
    };
  } catch {
    return { ok: false, status: 500 };
  }
}

export async function fetchOpenIssuesPage(
  token: string,
  fullName: string,
  page: number,
  perPage: number,
): Promise<{
  items: ReturnType<typeof mapIssue>[];
  total_count: number;
  has_more: boolean;
  ok: boolean;
}> {
  const q = encodeURIComponent(`repo:${fullName} is:issue is:open`);
  const url = `https://api.github.com/search/issues?q=${q}&sort=updated&order=desc&page=${page}&per_page=${perPage}`;
  const res = await ghJson<{
    total_count?: number;
    incomplete_results?: boolean;
    items?: GhIssue[];
  }>(token, url);

  if (!res.ok) {
    const base = `https://api.github.com/repos/${fullName}`;
    const list = await ghJson<GhIssue[]>(
      token,
      `${base}/issues?state=open&per_page=${perPage}&page=${page}&sort=updated&direction=desc`,
    );
    if (!list.ok || !Array.isArray(list.data)) {
      return { items: [], total_count: 0, has_more: false, ok: false };
    }
    const pure = list.data.filter((i) => i && !i.pull_request).map(mapIssue);
    return {
      items: pure,
      total_count: pure.length,
      has_more: hasNextLink(list.headers.get("link")),
      ok: true,
    };
  }

  const items = (res.data.items || []).map(mapIssue);
  const total = typeof res.data.total_count === "number" ? res.data.total_count : items.length;
  const has_more = page * perPage < total;
  return { items, total_count: total, has_more, ok: true };
}

export async function fetchOpenPrsPage(
  token: string,
  owner: string,
  repo: string,
  page: number,
  perPage: number,
): Promise<{
  items: ReturnType<typeof mapPull>[];
  total_count: number | null;
  has_more: boolean;
  ok: boolean;
}> {
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  const res = await ghJson<GhPull[]>(
    token,
    `${base}/pulls?state=open&per_page=${perPage}&page=${page}&sort=updated&direction=desc`,
  );
  if (!res.ok || !Array.isArray(res.data)) {
    return { items: [], total_count: null, has_more: false, ok: false };
  }
  return {
    items: res.data.map(mapPull),
    total_count: null,
    has_more: hasNextLink(res.headers.get("link")),
    ok: true,
  };
}

export async function fetchContributorsTotal(
  token: string,
  owner: string,
  repo: string,
): Promise<number | null> {
  const res = await ghFetch(
    token,
    `https://api.github.com/repos/${owner}/${repo}/contributors?per_page=1&page=1&anon=false`,
  );
  if (!res.ok) {
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      markGithubTokenFailure(token);
    }
    if (res.status === 204) return 0;
    return null;
  }

  const last = parseLastPage(res.headers.get("link"));
  if (last != null) return last;

  try {
    const data = (await res.json()) as GhContributor[];
    return Array.isArray(data) ? data.filter((c) => c?.login).length : 0;
  } catch {
    return null;
  }
}

export async function fetchContributorsPage(
  token: string,
  owner: string,
  repo: string,
  page: number,
  perPage: number,
): Promise<{
  items: {
    login: string;
    avatar_url: string | null;
    html_url: string;
    contributions: number;
  }[];
  has_more: boolean;
  total_count: number | null;
  ok: boolean;
}> {
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  const res = await ghJson<GhContributor[]>(
    token,
    `${base}/contributors?per_page=${perPage}&page=${page}&anon=false`,
  );
  if (!res.ok || !Array.isArray(res.data)) {
    return { items: [], has_more: false, total_count: null, ok: false };
  }
  const items = res.data
    .filter((c) => c?.login)
    .map((c) => ({
      login: c.login!,
      avatar_url: c.avatar_url || null,
      html_url: c.html_url || `https://github.com/${c.login}`,
      contributions: c.contributions ?? 0,
    }));
  const link = res.headers.get("link");
  const has_more = hasNextLink(link);
  const total_count = !has_more && !parseLastPage(link) ? items.length : null;
  return {
    items,
    has_more,
    total_count,
    ok: true,
  };
}

export async function fetchRepoMarkdown(
  token: string,
  owner: string,
  repo: string,
  candidates: string[],
): Promise<{ markdown: string | null; path: string | null }> {
  for (const path of candidates) {
    const res = await ghFetch(
      token,
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
    );
    if (!res.ok) continue;
    try {
      const data = (await res.json()) as {
        content?: string;
        encoding?: string;
        path?: string;
        download_url?: string;
      };
      if (data.encoding === "base64" && data.content) {
        const markdown = Buffer.from(
          data.content.replace(/\n/g, ""),
          "base64",
        ).toString("utf8");
        return { markdown, path: data.path || path };
      }
      if (data.download_url) {
        const raw = await fetch(data.download_url, { cache: "no-store" });
        if (raw.ok) {
          return { markdown: await raw.text(), path: data.path || path };
        }
      }
    } catch {
      continue;
    }
  }
  return { markdown: null, path: null };
}

export async function fetchReadme(
  token: string,
  owner: string,
  repo: string,
): Promise<{ html: string | null; markdown: string | null }> {
  const url = `https://api.github.com/repos/${owner}/${repo}/readme`;

  const [htmlRes, jsonRes] = await Promise.all([
    ghFetch(token, url, "application/vnd.github.html"),
    ghFetch(token, url, "application/vnd.github+json"),
  ]);

  let html: string | null = null;
  let markdown: string | null = null;

  if (htmlRes.ok) {
    try {
      const text = await htmlRes.text();
      if (text?.trim()) html = text;
    } catch {
      /* ignore */
    }
  } else if (
    htmlRes.status === 401 ||
    htmlRes.status === 403 ||
    htmlRes.status === 429
  ) {
    markGithubTokenFailure(token);
  }

  if (jsonRes.ok) {
    try {
      const data = (await jsonRes.json()) as {
        content?: string;
        encoding?: string;
        download_url?: string;
      };
      if (data.encoding === "base64" && data.content) {
        markdown = Buffer.from(
          data.content.replace(/\n/g, ""),
          "base64",
        ).toString("utf8");
      } else if (data.download_url) {
        const raw = await fetch(data.download_url, { cache: "no-store" });
        if (raw.ok) markdown = await raw.text();
      }
    } catch {
      /* ignore */
    }
  }

  if (!markdown) {
    const fb = await fetchRepoMarkdown(token, owner, repo, [
      "README.md",
      "Readme.md",
      "readme.md",
      "README.MD",
    ]);
    markdown = fb.markdown;
  }

  return { html, markdown };
}

export async function fetchCommitActivity(
  token: string,
  owner: string,
  repo: string,
): Promise<{ week: number; total: number; days: number[] }[] | null> {
  const res = await ghFetch(
    token,
    `https://api.github.com/repos/${owner}/${repo}/stats/commit_activity`,
  );
  if (res.status === 202) return null;
  if (!res.ok) {
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      markGithubTokenFailure(token);
    }
    return null;
  }
  try {
    const data = (await res.json()) as Array<{
      week?: number;
      total?: number;
      days?: number[];
    }>;
    if (!Array.isArray(data)) return null;
    return data.map((w) => ({
      week: Number(w.week) || 0,
      total: Number(w.total) || 0,
      days: Array.isArray(w.days) ? w.days.map((d) => Number(d) || 0) : [],
    }));
  } catch {
    return null;
  }
}

export async function fetchParticipation(
  token: string,
  owner: string,
  repo: string,
): Promise<{ all: number[]; owner: number[] } | null> {
  const res = await ghFetch(
    token,
    `https://api.github.com/repos/${owner}/${repo}/stats/participation`,
  );
  if (res.status === 202) return null;
  if (!res.ok) {
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      markGithubTokenFailure(token);
    }
    return null;
  }
  try {
    const data = (await res.json()) as { all?: number[]; owner?: number[] };
    return {
      all: Array.isArray(data.all) ? data.all.map((n) => Number(n) || 0) : [],
      owner: Array.isArray(data.owner)
        ? data.owner.map((n) => Number(n) || 0)
        : [],
    };
  } catch {
    return null;
  }
}

export type GqlAnalytics = {
  total_issues: number;
  open_issues: number;
  closed_issues: number;
  total_prs: number;
  open_prs: number;
  closed_prs: number;
  merged_prs: number;
  total_commits: number;
  releases_count: number;
  tags_count: number;
  disk_usage_kb: number;
  created_at: string | null;
  updated_at: string | null;
  pushed_at: string | null;
  is_archived: boolean;
  is_fork: boolean;
  is_template: boolean;
  has_issues: boolean;
  has_wiki: boolean;
  has_projects: boolean;
  has_discussions: boolean;
  primary_language_color: string | null;
  languages: { name: string; bytes: number; color: string | null }[];
  languages_total_bytes: number;
};

export async function fetchGraphqlAnalytics(
  token: string,
  owner: string,
  repo: string,
): Promise<GqlAnalytics | null> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "ossium-App",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query($owner: String!, $name: String!) {
          repository(owner: $owner, name: $name) {
            createdAt
            updatedAt
            pushedAt
            diskUsage
            isArchived
            isFork
            isTemplate
            hasIssuesEnabled
            hasWikiEnabled
            hasProjectsEnabled
            hasDiscussionsEnabled
            issues { totalCount }
            openIssues: issues(states: OPEN) { totalCount }
            closedIssues: issues(states: CLOSED) { totalCount }
            pullRequests { totalCount }
            openPullRequests: pullRequests(states: OPEN) { totalCount }
            closedPullRequests: pullRequests(states: CLOSED) { totalCount }
            mergedPullRequests: pullRequests(states: MERGED) { totalCount }
            releases { totalCount }
            refs(refPrefix: "refs/tags/") { totalCount }
            primaryLanguage { name color }
            languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
              totalSize
              edges { size node { name color } }
            }
            defaultBranchRef {
              target {
                ... on Commit {
                  history { totalCount }
                }
              }
            }
          }
        }
      `,
      variables: { owner, name: repo },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      markGithubTokenFailure(token);
    }
    return null;
  }

  try {
    const body = (await res.json()) as {
      data?: {
        repository?: {
          createdAt?: string;
          updatedAt?: string;
          pushedAt?: string;
          diskUsage?: number;
          isArchived?: boolean;
          isFork?: boolean;
          isTemplate?: boolean;
          hasIssuesEnabled?: boolean;
          hasWikiEnabled?: boolean;
          hasProjectsEnabled?: boolean;
          hasDiscussionsEnabled?: boolean;
          issues?: { totalCount?: number };
          openIssues?: { totalCount?: number };
          closedIssues?: { totalCount?: number };
          pullRequests?: { totalCount?: number };
          openPullRequests?: { totalCount?: number };
          closedPullRequests?: { totalCount?: number };
          mergedPullRequests?: { totalCount?: number };
          releases?: { totalCount?: number };
          refs?: { totalCount?: number };
          primaryLanguage?: { name?: string; color?: string } | null;
          languages?: {
            totalSize?: number;
            edges?: Array<{
              size?: number;
              node?: { name?: string; color?: string } | null;
            } | null> | null;
          } | null;
          defaultBranchRef?: {
            target?: { history?: { totalCount?: number } } | null;
          } | null;
        } | null;
      };
    };
    const n = body.data?.repository;
    if (!n) return null;

    const langEdges = n.languages?.edges || [];
    const languages = langEdges
      .filter((e): e is NonNullable<typeof e> => Boolean(e?.node?.name))
      .map((e) => ({
        name: e.node!.name!,
        bytes: Number(e.size) || 0,
        color: e.node?.color || null,
      }));

    return {
      total_issues: Number(n.issues?.totalCount) || 0,
      open_issues: Number(n.openIssues?.totalCount) || 0,
      closed_issues: Number(n.closedIssues?.totalCount) || 0,
      total_prs: Number(n.pullRequests?.totalCount) || 0,
      open_prs: Number(n.openPullRequests?.totalCount) || 0,
      closed_prs: Number(n.closedPullRequests?.totalCount) || 0,
      merged_prs: Number(n.mergedPullRequests?.totalCount) || 0,
      total_commits:
        Number(n.defaultBranchRef?.target?.history?.totalCount) || 0,
      releases_count: Number(n.releases?.totalCount) || 0,
      tags_count: Number(n.refs?.totalCount) || 0,
      disk_usage_kb: Number(n.diskUsage) || 0,
      created_at: n.createdAt || null,
      updated_at: n.updatedAt || null,
      pushed_at: n.pushedAt || null,
      is_archived: Boolean(n.isArchived),
      is_fork: Boolean(n.isFork),
      is_template: Boolean(n.isTemplate),
      has_issues: Boolean(n.hasIssuesEnabled),
      has_wiki: Boolean(n.hasWikiEnabled),
      has_projects: Boolean(n.hasProjectsEnabled),
      has_discussions: Boolean(n.hasDiscussionsEnabled),
      primary_language_color: n.primaryLanguage?.color || null,
      languages,
      languages_total_bytes: Number(n.languages?.totalSize) || 0,
    };
  } catch {
    return null;
  }
}

export type InsightsInput = {
  commitActivity: { week: number; total: number }[] | null;
  participation: { all: number[]; owner: number[] } | null;
  gql: GqlAnalytics | null;
  stars: number;
  forks: number;
  topContribShare: number | null;
};

export function buildInsights(input: InsightsInput): {
  activity_level: "dormant" | "low" | "moderate" | "high" | "very_high";
  activity_label: string;
  issue_resolution_rate: number | null;
  pr_merge_rate: number | null;
  health_score: number;
  health_label: string;
  recent_commits_4w: number;
  recent_commits_12w: number;
  commits_last_year: number;
  owner_commit_share: number | null;
  top_contributor_share: number | null;
  bus_factor_risk: "low" | "medium" | "high" | "unknown";
  insights: string[];
} {
  const weeks = input.commitActivity || [];
  const recent4 = weeks.slice(-4).reduce((s, w) => s + (w.total || 0), 0);
  const recent12 = weeks.slice(-12).reduce((s, w) => s + (w.total || 0), 0);
  const yearTotal = weeks.reduce((s, w) => s + (w.total || 0), 0);

  let activity_level: "dormant" | "low" | "moderate" | "high" | "very_high" =
    "dormant";
  if (recent4 >= 80) activity_level = "very_high";
  else if (recent4 >= 30) activity_level = "high";
  else if (recent4 >= 10) activity_level = "moderate";
  else if (recent4 >= 1) activity_level = "low";

  const activity_label =
    activity_level === "very_high"
      ? "Very high activity"
      : activity_level === "high"
        ? "High activity"
        : activity_level === "moderate"
          ? "Moderate activity"
          : activity_level === "low"
            ? "Low activity"
            : "Dormant / quiet";

  const gql = input.gql;
  const issue_resolution_rate =
    gql && gql.total_issues > 0
      ? Math.round((gql.closed_issues / gql.total_issues) * 100)
      : null;
  const pr_merge_rate =
    gql && gql.total_prs > 0
      ? Math.round((gql.merged_prs / gql.total_prs) * 100)
      : null;

  let owner_commit_share: number | null = null;
  if (input.participation && input.participation.all.length > 0) {
    const allSum = input.participation.all.reduce((a, b) => a + b, 0);
    const ownerSum = input.participation.owner.reduce((a, b) => a + b, 0);
    if (allSum > 0) {
      owner_commit_share = Math.round((ownerSum / allSum) * 100);
    }
  }

  const top_contributor_share = input.topContribShare;
  let bus_factor_risk: "low" | "medium" | "high" | "unknown" = "unknown";
  if (top_contributor_share != null) {
    if (top_contributor_share >= 70) bus_factor_risk = "high";
    else if (top_contributor_share >= 45) bus_factor_risk = "medium";
    else bus_factor_risk = "low";
  }

  let health = 40;
  if (activity_level === "very_high") health += 25;
  else if (activity_level === "high") health += 20;
  else if (activity_level === "moderate") health += 12;
  else if (activity_level === "low") health += 4;
  else health -= 10;

  if (issue_resolution_rate != null) {
    health += Math.round((issue_resolution_rate / 100) * 15);
  }
  if (pr_merge_rate != null) {
    health += Math.round((pr_merge_rate / 100) * 12);
  }
  if (input.stars >= 10000) health += 8;
  else if (input.stars >= 1000) health += 5;
  else if (input.stars >= 100) health += 2;

  if (gql?.is_archived) health = Math.min(health, 25);
  if (bus_factor_risk === "high") health -= 8;
  else if (bus_factor_risk === "low") health += 4;

  health = Math.max(0, Math.min(100, health));

  const health_label =
    health >= 80
      ? "Excellent"
      : health >= 65
        ? "Healthy"
        : health >= 45
          ? "Fair"
          : health >= 25
            ? "Needs attention"
            : "At risk";

  const insights: string[] = [];
  if (gql?.is_archived) {
    insights.push("This repository is archived and is no longer maintained.");
  }
  insights.push(
    `Commit activity over the last 4 weeks: ${recent4.toLocaleString()} commits (${activity_label.toLowerCase()}).`,
  );
  if (yearTotal > 0) {
    insights.push(
      `${yearTotal.toLocaleString()} commits in the last year across ${weeks.filter((w) => w.total > 0).length} active weeks.`,
    );
  }
  if (issue_resolution_rate != null && gql) {
    insights.push(
      `Issue resolution rate is ${issue_resolution_rate}% (${gql.closed_issues.toLocaleString()} closed of ${gql.total_issues.toLocaleString()} total).`,
    );
  }
  if (pr_merge_rate != null && gql) {
    insights.push(
      `PR merge rate is ${pr_merge_rate}% (${gql.merged_prs.toLocaleString()} merged of ${gql.total_prs.toLocaleString()} total).`,
    );
  }
  if (top_contributor_share != null) {
    insights.push(
      `Top contributor accounts for ~${top_contributor_share}% of listed contributions (bus-factor risk: ${bus_factor_risk}).`,
    );
  }
  if (owner_commit_share != null) {
    insights.push(
      `Repository owner authored ~${owner_commit_share}% of commits in the participation window.`,
    );
  }
  if (gql && gql.releases_count > 0) {
    insights.push(
      `${gql.releases_count.toLocaleString()} GitHub release${gql.releases_count === 1 ? "" : "s"} published.`,
    );
  }
  if (input.stars >= 1000) {
    insights.push(
      `Popular project with ${input.stars.toLocaleString()} stars and ${input.forks.toLocaleString()} forks.`,
    );
  }

  return {
    activity_level,
    activity_label,
    issue_resolution_rate,
    pr_merge_rate,
    health_score: health,
    health_label,
    recent_commits_4w: recent4,
    recent_commits_12w: recent12,
    commits_last_year: yearTotal,
    owner_commit_share,
    top_contributor_share,
    bus_factor_risk,
    insights,
  };
}
