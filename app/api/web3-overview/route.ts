import { NextRequest, NextResponse } from "next/server";
import WEB3_OSS from "@/data/web3-oss.json";
import {
  isWeb3CategoryId,
  parseWeb3CategoriesParam,
  type Web3CategoryId,
} from "@/lib/web3-categories";
import { getGithubTokens, markGithubTokenFailure } from "@/lib/github/tokens";
import { redis, setOptimizedCache } from "@/lib/redis";
import { sanitizeInput, validatePagination } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GitHub repo metadata cache — 6 hours */
const REPO_CACHE_TTL = 60 * 60 * 6;
/** Keep concurrent GitHub hits modest to avoid secondary rate limits on cold pages */
const CONCURRENCY = 6;
/** Separate cache namespace from Top OSS so catalogs never collide */
const REPO_CACHE_PREFIX = "web3:overview:repo:v1:";
const GITHUB_FETCH_RETRIES = 2;

type OSSEntry = {
  logo?: string;
  company?: string;
  repo: string;
  /** Curated catalog category (static; used for home filters) */
  category?: string;
  overrideLogo?: "yes" | "no";
};

export type OssOverviewRepo = {
  name?: string;
  language?: string | null;
  topics?: string[];
  stargazers_count?: number;
  forks_count?: number;
  /** Open issues only (excludes PRs) */
  issues_count?: number;
  /** Open pull requests only */
  prs_count?: number;
  imgUrl?: string;
  customLogo?: string;
  repoLink: string;
  description?: string | null;
  popularity: "legendary" | "famous" | "popular" | "rising";
  company?: string;
  /** Curated category from web3-oss.json */
  category?: Web3CategoryId | string;
  /** ISO timestamp of last push (approx. last commit activity) */
  pushed_at?: string | null;
  updated_at?: string | null;
};

function normalizeEntryCategory(raw?: string): Web3CategoryId | undefined {
  if (!raw) return undefined;
  const id = String(raw).trim().toLowerCase();
  return isWeb3CategoryId(id) ? id : undefined;
}

function popularityFromStars(stars: number): OssOverviewRepo["popularity"] {
  if (stars >= 50000) return "legendary";
  if (stars >= 10000) return "famous";
  if (stars >= 1000) return "popular";
  return "rising";
}

function uniqueEntries(): OSSEntry[] {
  const seen = new Set<string>();
  return (WEB3_OSS as OSSEntry[]).filter((entry) => {
    if (!entry.repo || !entry.repo.includes("/") || seen.has(entry.repo)) {
      return false;
    }
    seen.add(entry.repo);
    return true;
  });
}

function applyStaticFields(
  repo: OssOverviewRepo,
  entry: OSSEntry
): OssOverviewRepo {
  const category = normalizeEntryCategory(entry.category);
  return {
    ...repo,
    customLogo:
      entry.overrideLogo === "yes" && entry.logo ? entry.logo : undefined,
    company: entry.company,
    repoLink: entry.repo,
    ...(category ? { category } : {}),
  };
}

function fairScore(repo: OssOverviewRepo): number {
  const stars = repo.stargazers_count || 0;
  const forks = repo.forks_count || 0;
  const starScore = Math.log10(stars + 1);
  const forkScore = Math.log10(forks + 1);
  const popularityScore =
    repo.popularity === "legendary"
      ? 4
      : repo.popularity === "famous"
        ? 3
        : repo.popularity === "popular"
          ? 2
          : 1;
  const topicBonus = Math.min((repo.topics?.length || 0) * 0.2, 1);
  return (
    (starScore / 6) * 0.4 +
    (forkScore / 5) * 0.3 +
    (popularityScore / 4) * 0.2 +
    topicBonus * 0.1
  );
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, Math.max(items.length, 1)) }, () =>
      worker()
    )
  );
  return results;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** True when cached meta has usable activity + stats (not a cold stub). */
function isHydratedMeta(meta: OssOverviewRepo | null | undefined): meta is OssOverviewRepo {
  if (!meta) return false;
  const hasActivity = Boolean(meta.pushed_at || meta.updated_at);
  const hasStats =
    (typeof meta.stargazers_count === "number" && meta.stargazers_count > 0) ||
    (typeof meta.forks_count === "number" && meta.forks_count > 0) ||
    Boolean(meta.language) ||
    Boolean(meta.description);
  // Prefer entries that have both; accept stats-only if activity missing from legacy cache
  return hasActivity || hasStats;
}

function normalizeCachedRepo(
  cached: OssOverviewRepo | null | undefined,
  entry: OSSEntry
): OssOverviewRepo | null {
  if (!cached || typeof cached !== "object") return null;
  // Force refresh entries missing issue/PR totals (new card metrics)
  if (cached.issues_count === undefined || cached.prs_count === undefined) {
    return null;
  }
  // Force refresh entries that predate pushed_at / updated_at fields entirely
  if (cached.pushed_at === undefined && cached.updated_at === undefined) {
    // Still usable if we at least have star counts from an older shape
    if (!isHydratedMeta(cached)) return null;
  }
  // Reject empty stub-like payloads that may have been written erroneously
  if (!isHydratedMeta(cached)) return null;
  return applyStaticFields(cached, entry);
}

/** Batch-read repo meta keys via Redis pipeline (chunked to stay under payload limits). */
async function readCachedRepos(
  entries: OSSEntry[]
): Promise<(OssOverviewRepo | null)[]> {
  if (entries.length === 0) return [];

  const CHUNK = 100;
  const out: (OssOverviewRepo | null)[] = new Array(entries.length).fill(null);

  try {
    for (let start = 0; start < entries.length; start += CHUNK) {
      const slice = entries.slice(start, start + CHUNK);
      const pipeline = redis.pipeline();
      for (const entry of slice) {
        pipeline.get(`${REPO_CACHE_PREFIX}${entry.repo}`);
      }
      const raw = await pipeline.exec();
      for (let i = 0; i < slice.length; i++) {
        // Upstash pipeline.exec() returns results in order; tolerate missing slots
        let value: OssOverviewRepo | null = null;
        if (Array.isArray(raw) && i < raw.length) {
          const slot = raw[i];
          // Some clients wrap as [error, result] — unwrap if needed
          value = (Array.isArray(slot) ? slot[1] : slot) as OssOverviewRepo | null;
        }
        out[start + i] = normalizeCachedRepo(value, slice[i]);
      }
    }
    return out;
  } catch {
    // Fall back to empty metas (page will hydrate from GitHub)
    return entries.map(() => null);
  }
}
type GqlRepoNode = {
  name?: string;
  description?: string | null;
  stargazerCount?: number;
  forkCount?: number;
  pushedAt?: string | null;
  updatedAt?: string | null;
  primaryLanguage?: { name?: string } | null;
  repositoryTopics?: {
    nodes?: Array<{ topic?: { name?: string } | null } | null> | null;
  } | null;
  owner?: { avatarUrl?: string } | null;
  issues?: { totalCount?: number } | null;
  pullRequests?: { totalCount?: number } | null;
};

async function fetchRepoFromGithub(
  entry: OSSEntry,
  token: string
): Promise<OssOverviewRepo | null> {
  try {
    const [owner, name] = entry.repo.split("/");
    if (!owner || !name) return null;

    // GraphQL: stars + open issues + open PRs only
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
              name
              description
              stargazerCount
              forkCount
              pushedAt
              updatedAt
              primaryLanguage { name }
              repositoryTopics(first: 20) {
                nodes { topic { name } }
              }
              owner { avatarUrl }
              issues(states: OPEN) { totalCount }
              pullRequests(states: OPEN) { totalCount }
            }
          }
        `,
        variables: { owner, name },
      }),
      // Do NOT use Next data cache for authenticated GitHub calls — Redis is source of truth.
      cache: "no-store",
    });

    if (!res.ok) {
      if (res.status === 403 || res.status === 401 || res.status === 429) {
        markGithubTokenFailure(token);
      }
      return null;
    }

    const body = (await res.json()) as {
      data?: { repository?: GqlRepoNode | null };
      errors?: unknown[];
    };
    const raw = body.data?.repository;
    if (!raw) {
      // Missing/private repo or GraphQL error — treat as miss
      return null;
    }

    const stars = Number(raw.stargazerCount) || 0;
    const topics =
      raw.repositoryTopics?.nodes
        ?.map((n) => n?.topic?.name)
        .filter((t): t is string => Boolean(t)) || [];

    const pushedAt =
      typeof raw.pushedAt === "string"
        ? raw.pushedAt
        : typeof raw.updatedAt === "string"
          ? raw.updatedAt
          : null;

    const category = normalizeEntryCategory(entry.category);
    const repo: OssOverviewRepo = {
      name: raw.name || name,
      language: raw.primaryLanguage?.name || null,
      topics,
      stargazers_count: stars,
      forks_count: Number(raw.forkCount) || 0,
      issues_count: Number(raw.issues?.totalCount) || 0,
      prs_count: Number(raw.pullRequests?.totalCount) || 0,
      imgUrl: raw.owner?.avatarUrl,
      customLogo:
        entry.overrideLogo === "yes" && entry.logo ? entry.logo : undefined,
      repoLink: entry.repo,
      description: raw.description ?? null,
      popularity: popularityFromStars(stars),
      company: entry.company,
      ...(category ? { category } : {}),
      pushed_at: pushedAt,
      updated_at: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
    };

    // Only cache hydrated payloads so we never re-serve zeros from Redis
    if (isHydratedMeta(repo)) {
      setOptimizedCache(
        `${REPO_CACHE_PREFIX}${entry.repo}`,
        repo,
        REPO_CACHE_TTL
      ).catch(() => {});
    }

    return repo;
  } catch {
    return null;
  }
}

/**
 * Resolve a single repo: use hydrated cache, otherwise fetch GitHub with retries.
 * Always takes a fresh token per attempt so rotation spreads rate limits.
 */
async function resolveRepo(
  entry: OSSEntry,
  meta: OssOverviewRepo | null,
  allowGithub: boolean
): Promise<OssOverviewRepo | null> {
  if (meta && isHydratedMeta(meta)) return meta;
  if (!allowGithub) return meta;

  for (let attempt = 0; attempt < GITHUB_FETCH_RETRIES; attempt++) {
    const token = getGithubTokens();
    if (!token) return meta;

    const fetched = await fetchRepoFromGithub(entry, token);
    if (fetched && isHydratedMeta(fetched)) return fetched;

    // Brief backoff before retry (helps with secondary rate limits)
    if (attempt < GITHUB_FETCH_RETRIES - 1) {
      await sleep(150 * (attempt + 1));
    }
  }

  return meta;
}

function stubRepo(entry: OSSEntry): OssOverviewRepo {
  const category = normalizeEntryCategory(entry.category);
  return {
    name: entry.repo.split("/")[1],
    language: null,
    topics: [],
    stargazers_count: 0,
    forks_count: 0,
    issues_count: 0,
    prs_count: 0,
    repoLink: entry.repo,
    description: null,
    popularity: "rising",
    company: entry.company,
    customLogo:
      entry.overrideLogo === "yes" && entry.logo ? entry.logo : undefined,
    ...(category ? { category } : {}),
    pushed_at: null,
    updated_at: null,
  };
}

function isStubLike(repo: OssOverviewRepo): boolean {
  return (
    (repo.stargazers_count ?? 0) === 0 &&
    (repo.forks_count ?? 0) === 0 &&
    !repo.pushed_at &&
    !repo.updated_at &&
    !repo.language
  );
}

/** Parse optional non-negative integer query param; returns null if absent/invalid. */
function parseOptionalNonNegInt(raw: string | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

/**
 * Parse topics query: comma-separated, sanitized, lowercased, unique, max 10.
 * Empty tokens are dropped.
 */
function parseTopicsParam(raw: string): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const t = sanitizeInput(part).toLowerCase();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= 10) break;
  }
  return out;
}

const VALID_POPULARITY = new Set([
  "legendary",
  "famous",
  "popular",
  "rising",
]);

type MetaFilterOpts = {
  language: string;
  popularity: string;
  minStars: number | null;
  maxStars: number | null;
  minIssues: number | null;
  maxIssues: number | null;
  minPrs: number | null;
  maxPrs: number | null;
  topics: string[];
};

/** True when any filter needs GitHub/Redis repo metadata. */
function metaFiltersActive(opts: MetaFilterOpts): boolean {
  return (
    Boolean(opts.language) ||
    Boolean(opts.popularity) ||
    opts.minStars !== null ||
    opts.maxStars !== null ||
    opts.minIssues !== null ||
    opts.maxIssues !== null ||
    opts.minPrs !== null ||
    opts.maxPrs !== null ||
    opts.topics.length > 0
  );
}

/**
 * Apply metadata-based filters.
 * Call only after missing meta has been hydrated when filters are active
 * (see hydrateMissingMetas) — otherwise cold cache would exclude the catalog.
 */
function matchesMetaFilters(
  meta: OssOverviewRepo | null,
  opts: MetaFilterOpts
): boolean {
  const {
    language,
    popularity,
    minStars,
    maxStars,
    minIssues,
    maxIssues,
    minPrs,
    maxPrs,
    topics,
  } = opts;

  if (!metaFiltersActive(opts)) return true;
  // After hydrate, still-missing meta means private/deleted/unreachable
  if (!meta || !isHydratedMeta(meta)) return false;

  if (language && meta.language?.toLowerCase() !== language) {
    return false;
  }

  if (popularity && meta.popularity !== popularity) {
    return false;
  }

  if (minStars !== null || maxStars !== null) {
    const stars = meta.stargazers_count ?? 0;
    if (minStars !== null && stars < minStars) return false;
    if (maxStars !== null && stars > maxStars) return false;
  }

  if (minIssues !== null || maxIssues !== null) {
    const issues = meta.issues_count ?? 0;
    if (minIssues !== null && issues < minIssues) return false;
    if (maxIssues !== null && issues > maxIssues) return false;
  }

  if (minPrs !== null || maxPrs !== null) {
    const prs = meta.prs_count ?? 0;
    if (minPrs !== null && prs < minPrs) return false;
    if (maxPrs !== null && prs > maxPrs) return false;
  }

  // Topic filter: OR match — repo must include at least one selected topic
  if (topics.length > 0) {
    const repoTopics = (meta.topics || []).map((t) => t.toLowerCase());
    if (repoTopics.length === 0) return false;
    const hasAny = topics.some((t) => repoTopics.includes(t));
    if (!hasAny) return false;
  }

  return true;
}

type Ranked = {
  entry: OSSEntry;
  meta: OssOverviewRepo | null;
};

/**
 * When meta filters are active, fetch GitHub for any candidate missing hydrated
 * cache so we do not return empty pages on cold Redis (esp. new cache prefixes).
 */
async function hydrateMissingMetas(ranked: Ranked[]): Promise<Ranked[]> {
  const needIdx: number[] = [];
  for (let i = 0; i < ranked.length; i++) {
    if (!ranked[i].meta || !isHydratedMeta(ranked[i].meta)) {
      needIdx.push(i);
    }
  }
  if (needIdx.length === 0) return ranked;

  const resolved = await mapPool(needIdx, CONCURRENCY, async (i) => {
    const { entry, meta } = ranked[i];
    return {
      i,
      meta: await resolveRepo(entry, meta, true),
    };
  });

  const next = ranked.slice();
  for (const { i, meta } of resolved) {
    next[i] = { entry: ranked[i].entry, meta };
  }
  return next;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get("q") || "";
    const rawLanguage = searchParams.get("language") || "";
    const rawPopularity = searchParams.get("popularity") || "";
    const rawTopics = searchParams.get("topics") || "";
    const rawCategory = searchParams.get("category") || "";
    const rawPage = parseInt(searchParams.get("page") || "1", 10);
    const rawPerPage = parseInt(searchParams.get("per_page") || "30", 10);
    const rawOffset = searchParams.get("offset");
    const parsedOffset =
      rawOffset !== null && rawOffset !== ""
        ? parseInt(rawOffset, 10)
        : NaN;

    const query = sanitizeInput(rawQuery).toLowerCase();
    const language = sanitizeInput(rawLanguage).toLowerCase();
    const popularityRaw = sanitizeInput(rawPopularity).toLowerCase();
    const popularity = VALID_POPULARITY.has(popularityRaw) ? popularityRaw : "";
    const topics = parseTopicsParam(rawTopics);
    // Category is static on web3-oss.json — filter before Redis/GitHub (cheap + complete)
    const categories = parseWeb3CategoriesParam(sanitizeInput(rawCategory));

    // Range filters (optional). Cap extremes to avoid pathological values.
    const CAP = 10_000_000;
    let minStars = parseOptionalNonNegInt(searchParams.get("min_stars"));
    let maxStars = parseOptionalNonNegInt(searchParams.get("max_stars"));
    let minIssues = parseOptionalNonNegInt(searchParams.get("min_issues"));
    let maxIssues = parseOptionalNonNegInt(searchParams.get("max_issues"));
    let minPrs = parseOptionalNonNegInt(searchParams.get("min_prs"));
    let maxPrs = parseOptionalNonNegInt(searchParams.get("max_prs"));

    const clampOpt = (n: number | null) =>
      n === null ? null : Math.min(n, CAP);
    minStars = clampOpt(minStars);
    maxStars = clampOpt(maxStars);
    minIssues = clampOpt(minIssues);
    maxIssues = clampOpt(maxIssues);
    minPrs = clampOpt(minPrs);
    maxPrs = clampOpt(maxPrs);

    // Normalize inverted ranges (min > max) by swapping
    const normalizeRange = (
      min: number | null,
      max: number | null
    ): [number | null, number | null] => {
      if (min !== null && max !== null && min > max) return [max, min];
      return [min, max];
    };
    [minStars, maxStars] = normalizeRange(minStars, maxStars);
    [minIssues, maxIssues] = normalizeRange(minIssues, maxIssues);
    [minPrs, maxPrs] = normalizeRange(minPrs, maxPrs);

    const { sanitizedPage: page, sanitizedPerPage: perPage } =
      validatePagination(rawPage, Math.min(rawPerPage, 50));

    let entries = uniqueEntries();

    // Category filter — static catalog field (does not depend on GitHub cache)
    if (categories.length > 0) {
      const catSet = new Set(categories);
      entries = entries.filter((entry) => {
        const c = normalizeEntryCategory(entry.category);
        return c ? catSet.has(c) : false;
      });
    }

    // Text search against static web3-oss.json fields (no GitHub)
    if (query) {
      entries = entries.filter((entry) => {
        const repoName = entry.repo.split("/")[1]?.toLowerCase() || "";
        const full = entry.repo.toLowerCase();
        const company = (entry.company || "").toLowerCase();
        const category = (entry.category || "").toLowerCase();
        return (
          repoName.includes(query) ||
          full.includes(query) ||
          company.includes(query) ||
          category.includes(query)
        );
      });
    }

    // One Redis pipeline for all entries (avoids hundreds of sequential GETs on cold pages)
    const cachedMetas = await readCachedRepos(entries);

    let ranked: Ranked[] = entries.map((entry, i) => ({
      entry,
      meta: cachedMetas[i],
    }));

    const filterOpts: MetaFilterOpts = {
      language,
      popularity,
      minStars,
      maxStars,
      minIssues,
      maxIssues,
      minPrs,
      maxPrs,
      topics,
    };

    // Cold-cache fix: hydrate missing meta before applying language/stars/etc.
    // filters so uncached catalog entries are not silently dropped.
    if (metaFiltersActive(filterOpts)) {
      ranked = await hydrateMissingMetas(ranked);
    }

    ranked = ranked.filter((r) => matchesMetaFilters(r.meta, filterOpts));

    // Sort by fair score; hydrated results precede uncached entries.
    ranked.sort((a, b) => {

      const aHas = a.meta && isHydratedMeta(a.meta) ? 1 : 0;
      const bHas = b.meta && isHydratedMeta(b.meta) ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;

      if (a.meta && b.meta && isHydratedMeta(a.meta) && isHydratedMeta(b.meta)) {
        return fairScore(b.meta) - fairScore(a.meta);
      }
      return a.entry.repo.localeCompare(b.entry.repo);
    });

    const total = ranked.length;
    // Optional absolute repository offset
    const useOffset = Number.isFinite(parsedOffset) && parsedOffset >= 0;
    const start = useOffset
      ? Math.min(Math.floor(parsedOffset), total)
      : (() => {
          const totalPagesByPage =
            total === 0 ? 0 : Math.max(1, Math.ceil(total / perPage));
          const safePage =
            totalPagesByPage === 0
              ? 1
              : Math.min(Math.max(1, page), totalPagesByPage);
          return (safePage - 1) * perPage;
        })();
    const pageSlice = ranked.slice(start, start + perPage);
    const totalPages =
      total === 0 ? 0 : Math.max(1, Math.ceil(total / perPage));
    const safePage = useOffset
      ? Math.floor(start / perPage) + 1
      : total === 0
        ? 1
        : Math.min(Math.max(1, page), totalPages);
    const hasMore = start + perPage < total;

    // Only this page may hit GitHub (cache miss → fetch). Max = per_page (≤50).
    // Never drop slots: null GitHub responses become stubs so page size stays stable.
    const repos = await mapPool(pageSlice, CONCURRENCY, async ({ entry, meta }) => {
      const resolved = await resolveRepo(entry, meta, true);
      return resolved ?? stubRepo(entry);
    });

    const hydratedCount = repos.filter((r) => !isStubLike(r)).length;
    const mostlyStubs = repos.length > 0 && hydratedCount < Math.ceil(repos.length / 2);

    const response = NextResponse.json({
      repos,
      total,
      page: safePage,
      offset: start,
      per_page: perPage,
      total_pages: Math.max(1, totalPages),
      has_more: hasMore,
      updatedAt: new Date().toISOString(),
      cache_ttl_seconds: REPO_CACHE_TTL,
      hydrated: hydratedCount,
      incomplete: mostlyStubs,
    });

    // Never let CDN/browser cache a stub-heavy page
    if (mostlyStubs) {
      response.headers.set("Cache-Control", "private, no-store, max-age=0");
    } else {
      response.headers.set(
        "Cache-Control",
        "public, s-maxage=60, stale-while-revalidate=300"
      );
    }
    return response;
  } catch (error) {
    console.error("[web3-overview]", error);
    return NextResponse.json(
      { error: "Failed to load Web3 OSS overview" },
      { status: 500 }
    );
  }
}
