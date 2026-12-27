export type IssueItem = {
  number: number;
  title: string;
  html_url: string;
  body?: string | null;
  user: { login: string; avatar_url: string | null };
  created_at: string | null;
  created_ago: string;
  labels: { name: string; color: string }[];
};

export type PrItem = {
  number: number;
  title: string;
  html_url: string;
  body?: string | null;
  user: { login: string; avatar_url: string | null };
  created_at: string | null;
  created_ago: string;
  draft?: boolean;
  labels: { name: string; color: string }[];
};

export type ContributorItem = {
  login: string;
  avatar_url: string | null;
  html_url: string;
  contributions: number;
};

export type PageSlice<T> = {
  items: T[];
  page: number;
  per_page: number;
  total_count?: number | null;
  has_more: boolean;
  count?: number | null;
};

export type RepoAnalyticsInsights = {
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
};

export type RepoAnalytics = {
  total_issues: number | null;
  open_issues: number;
  closed_issues: number | null;
  total_prs: number | null;
  open_prs: number;
  closed_prs: number | null;
  merged_prs: number | null;
  total_commits: number | null;
  releases_count: number | null;
  tags_count: number | null;
  disk_usage_kb: number | null;
  network_count: number;
  subscribers_count: number;
  size_kb: number | null;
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
  has_pages: boolean;
  primary_language_color: string | null;
  language_breakdown: {
    name: string;
    bytes: number;
    color: string | null;
    percent: number;
  }[];
  commit_activity_weekly: { week: number; total: number; label: string }[];
  commit_activity_monthly: { month: string; label: string; total: number }[];
  participation: { all: number[]; owner: number[] } | null;
  contributors_sample: {
    login: string;
    avatar_url: string | null;
    contributions: number;
  }[];
  insights: RepoAnalyticsInsights;
  stats_pending: boolean;
};

export type RepoDetail = {
  full_name: string;
  name: string;
  owner: { login: string; avatar_url: string; html_url: string };
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  languages: { name: string; bytes: number }[];
  topics: string[];
  license: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  open_prs_count: number;
  default_branch: string;
  created_at?: string | null;
  updated_at?: string | null;
  pushed_at?: string | null;
  last_commit_at: string | null;
  last_commit_ago: string;
  archived?: boolean;
  issues: PageSlice<IssueItem>;
  prs: PageSlice<PrItem>;
  contributors: PageSlice<ContributorItem>;
  analytics: RepoAnalytics | null;
  readme_html: string | null;
  readme_markdown: string | null;
  contributing_markdown: string | null;
  contributing_path: string | null;
  catalog: {
    company: string | null;
    logo: string | null;
  } | null;
};

export function emptySlice<T>(): PageSlice<T> {
  return {
    items: [],
    page: 1,
    per_page: 10,
    total_count: 0,
    has_more: false,
    count: 0,
  };
}

function emptyInsights(): RepoAnalyticsInsights {
  return {
    activity_level: "dormant",
    activity_label: "Unknown",
    issue_resolution_rate: null,
    pr_merge_rate: null,
    health_score: 0,
    health_label: "Unknown",
    recent_commits_4w: 0,
    recent_commits_12w: 0,
    commits_last_year: 0,
    owner_commit_share: null,
    top_contributor_share: null,
    bus_factor_risk: "unknown",
    insights: [],
  };
}

export function emptyAnalytics(): RepoAnalytics {
  return {
    total_issues: null,
    open_issues: 0,
    closed_issues: null,
    total_prs: null,
    open_prs: 0,
    closed_prs: null,
    merged_prs: null,
    total_commits: null,
    releases_count: null,
    tags_count: null,
    disk_usage_kb: null,
    network_count: 0,
    subscribers_count: 0,
    size_kb: null,
    created_at: null,
    updated_at: null,
    pushed_at: null,
    is_archived: false,
    is_fork: false,
    is_template: false,
    has_issues: true,
    has_wiki: false,
    has_projects: false,
    has_discussions: false,
    has_pages: false,
    primary_language_color: null,
    language_breakdown: [],
    commit_activity_weekly: [],
    commit_activity_monthly: [],
    participation: null,
    contributors_sample: [],
    insights: emptyInsights(),
    stats_pending: false,
  };
}

function coerceAnalytics(raw: unknown): RepoAnalytics | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Partial<RepoAnalytics>;
  const base = emptyAnalytics();
  const insightsRaw =
    a.insights && typeof a.insights === "object"
      ? (a.insights as Partial<RepoAnalyticsInsights>)
      : {};

  return {
    ...base,
    ...a,
    language_breakdown: Array.isArray(a.language_breakdown)
      ? a.language_breakdown
      : [],
    commit_activity_weekly: Array.isArray(a.commit_activity_weekly)
      ? a.commit_activity_weekly
      : [],
    commit_activity_monthly: Array.isArray(a.commit_activity_monthly)
      ? a.commit_activity_monthly
      : [],
    participation:
      a.participation &&
      typeof a.participation === "object" &&
      Array.isArray(a.participation.all)
        ? {
            all: a.participation.all,
            owner: Array.isArray(a.participation.owner)
              ? a.participation.owner
              : [],
          }
        : null,
    contributors_sample: Array.isArray(a.contributors_sample)
      ? a.contributors_sample
      : [],
    insights: {
      ...emptyInsights(),
      ...insightsRaw,
      insights: Array.isArray(insightsRaw.insights)
        ? insightsRaw.insights
        : [],
    },
    stats_pending: Boolean(a.stats_pending),
  };
}

/** Normalize API payload; fill missing page slices with empties (no legacy shapes). */
export function coerceRepoDetail(json: Partial<RepoDetail> & Record<string, unknown>): RepoDetail {
  const issues =
    json.issues && Array.isArray(json.issues.items)
      ? (json.issues as PageSlice<IssueItem>)
      : emptySlice<IssueItem>();
  const prs =
    json.prs && Array.isArray(json.prs.items)
      ? (json.prs as PageSlice<PrItem>)
      : emptySlice<PrItem>();
  const contributors =
    json.contributors &&
    typeof json.contributors === "object" &&
    Array.isArray((json.contributors as PageSlice<ContributorItem>).items)
      ? (json.contributors as PageSlice<ContributorItem>)
      : emptySlice<ContributorItem>();

  return {
    full_name: String(json.full_name || ""),
    name: String(json.name || ""),
    owner: (json.owner as RepoDetail["owner"]) || {
      login: "",
      avatar_url: "",
      html_url: "",
    },
    description: (json.description as string | null) ?? null,
    html_url: String(json.html_url || ""),
    homepage: (json.homepage as string | null) ?? null,
    language: (json.language as string | null) ?? null,
    languages: Array.isArray(json.languages)
      ? (json.languages as RepoDetail["languages"])
      : [],
    topics: Array.isArray(json.topics) ? (json.topics as string[]) : [],
    license: (json.license as string | null) ?? null,
    stargazers_count: Number(json.stargazers_count) || 0,
    forks_count: Number(json.forks_count) || 0,
    watchers_count: Number(json.watchers_count) || 0,
    open_issues_count: Number(json.open_issues_count) || 0,
    open_prs_count: Number(json.open_prs_count) || 0,
    default_branch: String(json.default_branch || "main"),
    created_at: (json.created_at as string | null) ?? null,
    updated_at: (json.updated_at as string | null) ?? null,
    pushed_at: (json.pushed_at as string | null) ?? null,
    last_commit_at: (json.last_commit_at as string | null) ?? null,
    last_commit_ago: String(json.last_commit_ago || "—"),
    archived: Boolean(json.archived),
    issues,
    prs,
    contributors,
    analytics: coerceAnalytics(json.analytics),
    readme_html: (json.readme_html as string | null) ?? null,
    readme_markdown: (json.readme_markdown as string | null) ?? null,
    contributing_markdown: (json.contributing_markdown as string | null) ?? null,
    contributing_path: (json.contributing_path as string | null) ?? null,
    catalog: (json.catalog as RepoDetail["catalog"]) ?? null,
  };
}

export function formatRepoCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function formatDiskSize(kb: number | null | undefined): string {
  if (kb == null || !Number.isFinite(kb) || kb < 0) return "—";
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
