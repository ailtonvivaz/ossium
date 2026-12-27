import OSS from "@/data/OSS.json";
import {
  isOssCategoryId,
  type OssCategoryId,
} from "@/lib/oss-categories";
import { getGithubTokens, markGithubTokenFailure } from "@/lib/github/tokens";
import { redis, setOptimizedCache } from "@/lib/redis";
import { sanitizeInput } from "@/lib/security";

export const REPO_CACHE_TTL = 60 * 60 * 6;
export const CONCURRENCY = 6;
export const REPO_CACHE_PREFIX = "oss:overview:repo:v7:";
export const GITHUB_FETCH_RETRIES = 2;

export type OSSEntry = {
  logo?: string;
  company?: string;
  repo: string;
  category?: string;
  overrideLogo?: "yes" | "no";
};

export type OssOverviewRepo = {
  name?: string;
  language?: string | null;
  topics?: string[];
  stargazers_count?: number;
  forks_count?: number;
  issues_count?: number;
  prs_count?: number;
  imgUrl?: string;
  customLogo?: string;
  repoLink: string;
  description?: string | null;
  popularity: "legendary" | "famous" | "popular" | "rising";
  company?: string;
  category?: OssCategoryId | string;
  pushed_at?: string | null;
  updated_at?: string | null;
};

export const VALID_POPULARITY = new Set([
  "legendary",
  "famous",
  "popular",
  "rising",
]);

export type MetaFilterOpts = {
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

export type Ranked = {
  entry: OSSEntry;
  meta: OssOverviewRepo | null;
};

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

function normalizeEntryCategory(raw?: string): OssCategoryId | undefined {
  if (!raw) return undefined;
  const id = String(raw).trim().toLowerCase();
  return isOssCategoryId(id) ? id : undefined;
}

export function popularityFromStars(stars: number): OssOverviewRepo["popularity"] {
  if (stars >= 50000) return "legendary";
  if (stars >= 10000) return "famous";
  if (stars >= 1000) return "popular";
  return "rising";
}

export function uniqueEntries(): OSSEntry[] {
  const seen = new Set<string>();
  return (OSS as OSSEntry[]).filter((entry) => {
    if (!entry.repo || !entry.repo.includes("/") || seen.has(entry.repo)) {
      return false;
    }
    seen.add(entry.repo);
    return true;
  });
}

export function applyStaticFields(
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

export function fairScore(repo: OssOverviewRepo): number {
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

export async function mapPool<T, R>(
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

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isHydratedMeta(meta: OssOverviewRepo | null | undefined): meta is OssOverviewRepo {
  if (!meta) return false;
  const hasActivity = Boolean(meta.pushed_at || meta.updated_at);
  const hasStats =
    (typeof meta.stargazers_count === "number" && meta.stargazers_count > 0) ||
    (typeof meta.forks_count === "number" && meta.forks_count > 0) ||
    Boolean(meta.language) ||
    Boolean(meta.description);
  return hasActivity || hasStats;
}

export function normalizeCachedRepo(
  cached: OssOverviewRepo | null | undefined,
  entry: OSSEntry
): OssOverviewRepo | null {
  if (!cached || typeof cached !== "object") return null;
  if (cached.issues_count === undefined || cached.prs_count === undefined) {
    return null;
  }
  if (cached.pushed_at === undefined && cached.updated_at === undefined) {
    if (!isHydratedMeta(cached)) return null;
  }
  if (!isHydratedMeta(cached)) return null;
  return applyStaticFields(cached, entry);
}

export async function readCachedRepos(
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
        let value: OssOverviewRepo | null = null;
        if (Array.isArray(raw) && i < raw.length) {
          const slot = raw[i];
          value = (Array.isArray(slot) ? slot[1] : slot) as OssOverviewRepo | null;
        }
        out[start + i] = normalizeCachedRepo(value, slice[i]);
      }
    }
    return out;
  } catch {
    return entries.map(() => null);
  }
}

async function fetchRepoFromGithub(
  entry: OSSEntry,
  token: string
): Promise<OssOverviewRepo | null> {
  try {
    const [owner, name] = entry.repo.split("/");
    if (!owner || !name) return null;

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

export async function resolveRepo(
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

    if (attempt < GITHUB_FETCH_RETRIES - 1) {
      await sleep(150 * (attempt + 1));
    }
  }

  return meta;
}

export function stubRepo(entry: OSSEntry): OssOverviewRepo {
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

export function isStubLike(repo: OssOverviewRepo): boolean {
  return (
    (repo.stargazers_count ?? 0) === 0 &&
    (repo.forks_count ?? 0) === 0 &&
    !repo.pushed_at &&
    !repo.updated_at &&
    !repo.language
  );
}

export function parseOptionalNonNegInt(raw: string | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

export function parseTopicsParam(raw: string): string[] {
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

export function metaFiltersActive(opts: MetaFilterOpts): boolean {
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

export function matchesMetaFilters(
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

  if (topics.length > 0) {
    const repoTopics = (meta.topics || []).map((t) => t.toLowerCase());
    if (repoTopics.length === 0) return false;
    const hasAny = topics.some((t) => repoTopics.includes(t));
    if (!hasAny) return false;
  }

  return true;
}

export async function hydrateMissingMetas(ranked: Ranked[]): Promise<Ranked[]> {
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
