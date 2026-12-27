import { NextRequest, NextResponse } from 'next/server';
import { getGithubTokens, markGithubTokenFailure } from '@/lib/github/tokens';
import { sanitizeInput, validatePagination, isValidSearchQuery } from '@/lib/security';
import ycData from '@/data/OSS.json';
import { analyzeIssueQuality, IssueQualityResult } from '@/lib/filters/issue-quality';
import { fetchRepoMetadata, RepoMetadata } from '@/lib/filters/oss-repo-filter';
import { getOptimizedCache, setOptimizedCache } from '@/lib/redis';

// Light minimum stars so we avoid personal junk while still casting a wide net.
// Applied to broad discovery only — curated OSS.json repos skip this (already allowlisted).
const MIN_REPO_STARS = 10;

// Cap how many issues we keep / cache per filter combo.
const MAX_ISSUES = 500;

// Search API: ~30 req/min authenticated. Keep this lean.
const SEARCH_CONCURRENCY = 3;
const PAGES_PER_QUERY = 3; // 100 results each → up to 300 per query shape
const MAX_METADATA_ENRICH = 60;

const LIST_CACHE_TTL = 60 * 10; // 10 minutes
const EMPTY_CACHE_TTL = 30; // short throttle so empty does not re-fan-out immediately

interface YCCompany {
  logo: string;
  company: string;
  repo: string;
  overrideLogo?: string;
}

interface GitHubIssue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  created_at: string;
  updated_at: string;
  comments: number;
  labels: Array<{
    name: string;
    color: string;
  }>;
  reactions: number;
  user: {
    login: string;
    avatar_url: string;
  };
  repo_owner: string;
  repo_name: string;
  language?: string | null;
  body?: string;
  quality?: IssueQualityResult;
  repo_stars?: number;
  repo_license?: string | null;
  repo_has_readme?: boolean;
  from_curated?: boolean;
}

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
  body: string;
  reactions?: { total_count: number };
};

type SearchPageResult =
  | { ok: true; items: SearchItem[] }
  | { ok: false; status: number; items: [] };

type SearchJob = {
  query: string;
  pages: number;
};

type CachedList = { issues: GitHubIssue[]; total_count: number };

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const i = nextIndex++;
      results[i] = await fn(items[i]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, Math.max(items.length, 1)) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

function getCuratedRepoSet(): Set<string> {
  return new Set(
    (ycData as YCCompany[])
      .map((c) => c.repo?.toLowerCase())
      .filter((r): r is string => !!r && r.includes('/'))
  );
}

function getCuratedRepoList(): string[] {
  return Array.from(
    new Set(
      (ycData as YCCompany[])
        .map((c) => c.repo)
        .filter((r): r is string => !!r && r.includes('/'))
    )
  );
}

function normalizeIssue(
  item: SearchItem,
  metadata: RepoMetadata | null | undefined,
  curatedRepos: Set<string>
): GitHubIssue | null {
  const repoPath = item.repository_url?.replace('https://api.github.com/repos/', '');
  if (!repoPath) return null;

  const [repoOwner, repoName] = repoPath.split('/');
  if (!repoOwner || !repoName) return null;

  const fullName = `${repoOwner}/${repoName}`.toLowerCase();
  const fromCurated = curatedRepos.has(fullName);

  const issue: GitHubIssue = {
    number: item.number,
    title: item.title,
    html_url: item.html_url,
    state: item.state,
    created_at: item.created_at,
    updated_at: item.updated_at,
    comments: item.comments || 0,
    labels: item.labels || [],
    user: item.user || { login: 'unknown', avatar_url: '' },
    body: item.body || '',
    repo_owner: repoOwner,
    repo_name: repoName,
    language: metadata?.language || null,
    reactions: item.reactions?.total_count || 0,
    repo_stars: metadata?.stargazers_count,
    repo_license: metadata?.license?.name || metadata?.license?.key || null,
    repo_has_readme: metadata?.has_readme,
    from_curated: fromCurated,
  };

  issue.quality = analyzeIssueQuality({
    title: issue.title,
    body: issue.body,
    labels: issue.labels,
    comments: issue.comments,
    user: issue.user,
    created_at: issue.created_at,
  });

  return issue;
}

async function searchGitHubIssuesPage(
  searchQuery: string,
  token: string,
  page: number
): Promise<SearchPageResult> {
  const searchUrl =
    `https://api.github.com/search/issues?q=${encodeURIComponent(searchQuery)}` +
    `&sort=updated&order=desc&per_page=100&page=${page}`;

  try {
    const response = await fetch(searchUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'ossium-App',
      },
    });

    if (!response.ok) {
      if (response.status === 403 || response.status === 401) {
        markGithubTokenFailure(token);
      }
      console.warn(
        `[oss-issues] search failed status=${response.status} page=${page} qLen=${searchQuery.length}`
      );
      return { ok: false, status: response.status, items: [] };
    }

    const data = (await response.json()) as { items?: SearchItem[] };
    return {
      ok: true,
      items: Array.isArray(data.items) ? data.items : [],
    };
  } catch (err) {
    console.warn(
      '[oss-issues] search network error:',
      err instanceof Error ? err.message : err
    );
    return { ok: false, status: 0, items: [] };
  }
}

/** Fetch multiple pages for one query shape. Tracks success vs hard failure. */
async function searchMultiPage(
  searchQuery: string,
  pages: number
): Promise<{ items: SearchItem[]; attempts: number; successes: number; failures: number }> {
  const pageNums = Array.from({ length: pages }, (_, i) => i + 1);
  const results = await mapWithConcurrency(pageNums, 2, async (page) => {
    const token = getGithubTokens();
    if (!token) {
      return { ok: false as const, status: 503, items: [] as SearchItem[] };
    }
    return searchGitHubIssuesPage(searchQuery, token, page);
  });

  let successes = 0;
  let failures = 0;
  const items: SearchItem[] = [];
  for (const r of results) {
    if (r.ok) {
      successes++;
      items.push(...r.items);
    } else {
      failures++;
    }
  }

  return { items, attempts: results.length, successes, failures };
}

/**
 * Build high-yield discovery search jobs.
 * Broad discovery first; optional label/language/user text refine it.
 * Without a label filter we also pull beginner-friendly streams.
 */
function buildDiscoveryJobs(label: string, language: string, query: string): SearchJob[] {
  // archived:false keeps dead projects out without extra REST metadata calls.
  const common = `is:issue is:open archived:false stars:>=${MIN_REPO_STARS}`;
  const langPart = language ? ` language:${language}` : '';
  const textPart = query ? ` ${query}` : '';

  if (label) {
    return [{ query: `${common} label:"${label}"${langPart}${textPart}`, pages: PAGES_PER_QUERY }];
  }

  return [
    { query: `${common}${langPart}${textPart}`, pages: PAGES_PER_QUERY },
    { query: `${common} label:"good first issue"${langPart}${textPart}`, pages: PAGES_PER_QUERY },
    { query: `${common} label:"help wanted"${langPart}${textPart}`, pages: PAGES_PER_QUERY },
  ];
}

/** Sample curated repos with repo: batches (bonus stream). No stars gate — already allowlisted. */
function buildCuratedRepoJobs(
  repos: string[],
  label: string,
  language: string,
  query: string,
  maxBatches: number
): SearchJob[] {
  const MAX_QUERY_LEN = 240;
  let base = 'is:issue is:open archived:false';
  if (label) base += ` label:"${label}"`;
  if (language) base += ` language:${language}`;
  if (query) base += ` ${query}`;

  const shuffled = shuffleInPlace([...repos]);
  const jobs: SearchJob[] = [];
  let current = base;

  for (const repo of shuffled) {
    const addition = ` repo:${repo}`;
    if (current !== base && current.length + addition.length > MAX_QUERY_LEN) {
      jobs.push({ query: current, pages: 1 });
      if (jobs.length >= maxBatches) return jobs;
      current = base;
    }
    current += addition;
  }
  if (current !== base && jobs.length < maxBatches) {
    jobs.push({ query: current, pages: 1 });
  }
  return jobs;
}

function dedupeSearchItems(items: SearchItem[]): SearchItem[] {
  const seen = new Set<string>();
  const out: SearchItem[] = [];
  for (const item of items) {
    const repoPath = item.repository_url?.replace('https://api.github.com/repos/', '') || '';
    const key = `${repoPath}#${item.number}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/**
 * Optionally enrich issues with repo metadata.
 * Prefer curated repos, then repos that appear earliest after sort (first page of UI).
 */
async function enrichMetadata(
  items: SearchItem[],
  curatedRepos: Set<string>
): Promise<GitHubIssue[]> {
  // Normalize first (cheap), then choose which repos to enrich based on ranked order.
  const provisional: { issue: GitHubIssue; repoPath: string }[] = [];
  for (const item of items) {
    const issue = normalizeIssue(item, null, curatedRepos);
    if (!issue) continue;
    if (issue.quality?.label === 'Likely Spam') continue;
    const repoPath = `${issue.repo_owner}/${issue.repo_name}`;
    provisional.push({ issue, repoPath });
  }

  provisional.sort((a, b) => {
    if (a.issue.from_curated !== b.issue.from_curated) {
      return a.issue.from_curated ? -1 : 1;
    }
    return (
      new Date(b.issue.updated_at).getTime() - new Date(a.issue.updated_at).getTime()
    );
  });

  const pathsToEnrich: string[] = [];
  const pathSeen = new Set<string>();
  for (const { repoPath } of provisional) {
    const key = repoPath.toLowerCase();
    if (pathSeen.has(key)) continue;
    pathSeen.add(key);
    pathsToEnrich.push(repoPath);
    if (pathsToEnrich.length >= MAX_METADATA_ENRICH) break;
  }

  const metaMap = new Map<string, RepoMetadata | null>();
  await mapWithConcurrency(pathsToEnrich, 4, async (path) => {
    const token = getGithubTokens();
    if (!token) return;
    const [owner, name] = path.split('/');
    if (!owner || !name) return;
    metaMap.set(path.toLowerCase(), await fetchRepoMetadata(owner, name, token));
  });

  return provisional.map(({ issue, repoPath }) => {
    const meta = metaMap.get(repoPath.toLowerCase());
    if (!meta) return issue;
    return {
      ...issue,
      language: meta.language || issue.language,
      repo_stars: meta.stargazers_count,
      repo_license: meta.license?.name || meta.license?.key || null,
      repo_has_readme: meta.has_readme,
    };
  });
}

function dedupeIssues(issues: GitHubIssue[]): GitHubIssue[] {
  const seen = new Set<string>();
  const out: GitHubIssue[] = [];
  for (const issue of issues) {
    const key = `${issue.repo_owner}/${issue.repo_name}#${issue.number}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(issue);
  }
  return out;
}

function sortIssues(issues: GitHubIssue[]): GitHubIssue[] {
  return issues.sort((a, b) => {
    if (a.from_curated !== b.from_curated) {
      return a.from_curated ? -1 : 1;
    }
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });
}

function paginatedJson(
  issues: GitHubIssue[],
  totalCount: number,
  page: number,
  perPage: number,
  cacheHeader: string,
  xCache: 'HIT' | 'MISS'
) {
  const startIdx = (page - 1) * perPage;
  const endIdx = startIdx + perPage;
  const response = NextResponse.json({
    total_count: totalCount,
    issues: issues.slice(startIdx, endIdx),
    page,
    per_page: perPage,
    has_more: endIdx < totalCount,
  });
  response.headers.set('Cache-Control', cacheHeader);
  response.headers.set('X-Cache', xCache);
  return response;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get('q') || '';
    const rawLabel = searchParams.get('label') || '';
    const rawLanguage = searchParams.get('language') || '';
    const rawPage = parseInt(searchParams.get('page') || '1');
    const rawPerPage = parseInt(searchParams.get('per_page') || '30');

    if (!isValidSearchQuery(rawQuery)) {
      return NextResponse.json({ error: 'Invalid search query' }, { status: 400 });
    }

    const query = sanitizeInput(rawQuery);
    const label = sanitizeInput(rawLabel);
    const language = sanitizeInput(rawLanguage);
    const { sanitizedPage: page, sanitizedPerPage: perPage } = validatePagination(
      rawPage,
      Math.min(rawPerPage, 100)
    );

    // v4: serve empty cache for short TTL; distinguish search failure from empty success.
    const listCacheKey = `oss-issues:list:v4:${query}|${label}|${language}`;

    const cachedList = await getOptimizedCache<CachedList>(listCacheKey);
    // Serve both non-empty and empty caches. Empty uses a short TTL so we throttle
    // retries without looking "stuck empty" for 10 minutes.
    if (cachedList && Array.isArray(cachedList.issues)) {
      const isEmpty = cachedList.issues.length === 0;
      return paginatedJson(
        cachedList.issues,
        cachedList.total_count,
        page,
        perPage,
        isEmpty
          ? 'public, s-maxage=30, stale-while-revalidate=60'
          : 'public, s-maxage=600, stale-while-revalidate=1200',
        'HIT'
      );
    }

    const token = getGithubTokens();
    if (!token) {
      return NextResponse.json({ error: 'No GitHub tokens available' }, { status: 503 });
    }

    const curatedRepos = getCuratedRepoSet();
    const curatedList = getCuratedRepoList();

    const jobs: SearchJob[] = [
      ...buildDiscoveryJobs(label, language, query),
      ...buildCuratedRepoJobs(curatedList, label, language, query, /* maxBatches */ 4),
    ];

    const jobResults = await mapWithConcurrency(jobs, SEARCH_CONCURRENCY, async (job) => {
      try {
        return await searchMultiPage(job.query, job.pages);
      } catch (err) {
        console.warn(
          '[oss-issues] job failed:',
          err instanceof Error ? err.message : err
        );
        return { items: [] as SearchItem[], attempts: job.pages, successes: 0, failures: job.pages };
      }
    });

    let totalAttempts = 0;
    let totalSuccesses = 0;
    let totalFailures = 0;
    const rawItems: SearchItem[] = [];
    for (const r of jobResults) {
      totalAttempts += r.attempts;
      totalSuccesses += r.successes;
      totalFailures += r.failures;
      rawItems.push(...r.items);
    }

    // All (or effectively all) GitHub search calls failed → do not pretend "no issues".
    // Returning 503 avoids caching a blank success and matches the production failure mode
    // users were seeing as "No issues found".
    if (totalSuccesses === 0 && totalAttempts > 0) {
      console.error(
        `[oss-issues] all searches failed attempts=${totalAttempts} failures=${totalFailures}`
      );
      return NextResponse.json(
        {
          error: 'GitHub search unavailable',
          message:
            'Could not reach GitHub issue search (rate limit or temporary error). Please try again shortly.',
        },
        {
          status: 503,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': '60',
          },
        }
      );
    }

    const uniqueItems = dedupeSearchItems(rawItems);
    let allIssues = dedupeIssues(await enrichMetadata(uniqueItems, curatedRepos));
    allIssues = sortIssues(allIssues).slice(0, MAX_ISSUES);

    console.log(
      `[oss-issues] jobs=${jobs.length} ok=${totalSuccesses}/${totalAttempts} raw=${rawItems.length} unique=${uniqueItems.length} final=${allIssues.length} curatedHits=${allIssues.filter((i) => i.from_curated).length}`
    );

    // Cache empty AND non-empty. Empty is short-lived so concurrent traffic does not
    // re-fan-out against a rate-limited GitHub, but genuine recovery is still quick.
    setOptimizedCache(
      listCacheKey,
      { issues: allIssues, total_count: allIssues.length },
      allIssues.length > 0 ? LIST_CACHE_TTL : EMPTY_CACHE_TTL
    ).catch(() => {});

    return paginatedJson(
      allIssues,
      allIssues.length,
      page,
      perPage,
      allIssues.length > 0
        ? 'public, s-maxage=600, stale-while-revalidate=1200'
        : 'public, s-maxage=30, stale-while-revalidate=60',
      'MISS'
    );
  } catch (error) {
    console.error('Error fetching issues:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch issues',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
