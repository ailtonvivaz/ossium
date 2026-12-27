import { getGithubTokens, markGithubTokenFailure } from "@/lib/github/tokens";
import { redis, setOptimizedCache } from "@/lib/redis";
import OSS from "@/data/OSS.json";

/** Align with oss-overview Redis keys so we reuse home-page hydration. */
const REPO_CACHE_PREFIX = "oss:overview:repo:v5:";
const REPO_CACHE_TTL = 60 * 60 * 6;

/** lowercase → original casing as in OSS.json (home overview cache keys) */
const CATALOG_CASING = (() => {
  const m = new Map<string, string>();
  for (const e of OSS as { repo?: string }[]) {
    if (e?.repo?.includes("/")) m.set(e.repo.toLowerCase(), e.repo);
  }
  return m;
})();

export type RepoMetrics = {
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  pushed_at: string | null;
  updated_at: string | null;
  topics: string[];
  popularity: "legendary" | "famous" | "popular" | "rising";
  description: string | null;
  /** Owner avatar from GitHub */
  imgUrl: string | null;
  name: string | null;
};

function popularityFromStars(
  stars: number
): RepoMetrics["popularity"] {
  if (stars >= 50000) return "legendary";
  if (stars >= 10000) return "famous";
  if (stars >= 1000) return "popular";
  return "rising";
}

function fromCached(raw: unknown): RepoMetrics | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const stars = Number(o.stargazers_count) || 0;
  const forks = Number(o.forks_count) || 0;
  const language = typeof o.language === "string" ? o.language : null;
  const pushed_at = typeof o.pushed_at === "string" ? o.pushed_at : null;
  const updated_at = typeof o.updated_at === "string" ? o.updated_at : null;
  const description =
    typeof o.description === "string" ? o.description : null;
  const topics = Array.isArray(o.topics) ? o.topics.map(String) : [];
  if (
    !pushed_at &&
    !updated_at &&
    stars === 0 &&
    forks === 0 &&
    !language &&
    !description
  ) {
    return null;
  }
  return {
    stargazers_count: stars,
    forks_count: forks,
    language,
    pushed_at,
    updated_at,
    topics,
    popularity:
      typeof o.popularity === "string" &&
      ["legendary", "famous", "popular", "rising"].includes(o.popularity)
        ? (o.popularity as RepoMetrics["popularity"])
        : popularityFromStars(stars),
    description,
    imgUrl:
      typeof o.imgUrl === "string"
        ? o.imgUrl
        : typeof (o as { owner?: { avatar_url?: string } }).owner?.avatar_url ===
            "string"
          ? (o as { owner: { avatar_url: string } }).owner.avatar_url
          : null,
    name: typeof o.name === "string" ? o.name : null,
  };
}

async function fetchOneFromGithub(repo: string): Promise<RepoMetrics | null> {
  const token = getGithubTokens();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "ossium-App",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status === 403 || res.status === 401 || res.status === 429) {
        markGithubTokenFailure(token);
      }
      return null;
    }
    const raw = (await res.json()) as Record<string, unknown>;
    const stars = Number(raw.stargazers_count) || 0;
    const owner = raw.owner as { avatar_url?: string } | undefined;
    const metrics: RepoMetrics = {
      stargazers_count: stars,
      forks_count: Number(raw.forks_count) || 0,
      language: typeof raw.language === "string" ? raw.language : null,
      pushed_at:
        typeof raw.pushed_at === "string"
          ? raw.pushed_at
          : typeof raw.updated_at === "string"
            ? raw.updated_at
            : null,
      updated_at: typeof raw.updated_at === "string" ? raw.updated_at : null,
      topics: Array.isArray(raw.topics) ? raw.topics.map(String) : [],
      popularity: popularityFromStars(stars),
      description: typeof raw.description === "string" ? raw.description : null,
      imgUrl: typeof owner?.avatar_url === "string" ? owner.avatar_url : null,
      name: typeof raw.name === "string" ? raw.name : null,
    };
    await setOptimizedCache(
      `${REPO_CACHE_PREFIX}${repo}`,
      {
        ...metrics,
        repoLink: repo,
      },
      REPO_CACHE_TTL
    );
    return metrics;
  } catch {
    return null;
  }
}

/**
 * Batch-load stars/forks/language/last push for owner/repo keys.
 * Prefers Redis (shared with home OSS overview); misses hit GitHub.
 */
export async function getRepoMetricsMap(
  repoFullNames: string[]
): Promise<Map<string, RepoMetrics>> {
  const map = new Map<string, RepoMetrics>();
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const r of repoFullNames) {
    const normalized = r.trim().toLowerCase();
    if (!normalized.includes("/")) continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    unique.push(normalized);
  }
  if (unique.length === 0) return map;

  const missing: string[] = [];

  // Redis batch get — try catalog casing first (home overview), then lowercase
  try {
    const CHUNK = 50;
    for (let start = 0; start < unique.length; start += CHUNK) {
      const slice = unique.slice(start, start + CHUNK);
      const pipeline = redis.pipeline();
      for (const repo of slice) {
        const catalogKey = CATALOG_CASING.get(repo) || repo;
        pipeline.get(`${REPO_CACHE_PREFIX}${catalogKey}`);
      }
      const raw = await pipeline.exec();
      for (let i = 0; i < slice.length; i++) {
        const slot = Array.isArray(raw) ? raw[i] : null;
        const value = Array.isArray(slot) ? slot[1] : slot;
        const metrics = fromCached(value);
        if (metrics) map.set(slice[i], metrics);
        else missing.push(slice[i]);
      }
    }
  } catch {
    missing.push(...unique.filter((r) => !map.has(r)));
  }

  // Fetch misses with GitHub using catalog casing when known
  const missingFetch = missing.map(
    (r) => CATALOG_CASING.get(r) || r
  );

  // Cap concurrent GitHub fetches
  const CONCURRENCY = 4;
  let idx = 0;
  async function worker() {
    while (idx < missingFetch.length) {
      const i = idx++;
      const repo = missingFetch[i];
      const metrics = await fetchOneFromGithub(repo);
      if (metrics) map.set(repo.toLowerCase(), metrics);
    }
  }
  if (missingFetch.length > 0) {
    await Promise.all(
      Array.from(
        { length: Math.min(CONCURRENCY, missingFetch.length) },
        () => worker()
      )
    );
  }

  return map;
}
