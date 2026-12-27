import { NextResponse } from 'next/server';
import { getGithubTokens, markGithubTokenFailure } from '@/lib/github/tokens';

const ENRICH_CONCURRENCY = 6;

type GhSearchRepo = {
  full_name?: string;
  name?: string;
  owner?: { login?: string; avatar_url?: string };
  [key: string]: unknown;
};

type EnrichedRepo = GhSearchRepo & {
  issues_count: number;
  prs_count: number;
};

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
    Array.from(
      { length: Math.min(concurrency, Math.max(items.length, 1)) },
      () => worker()
    )
  );
  return results;
}

/** Fetch open issues + open PRs for a repo (GraphQL). */
async function fetchIssuePrCounts(
  fullName: string,
  token: string
): Promise<{ issues_count: number; prs_count: number }> {
  const [owner, name] = fullName.split('/');
  if (!owner || !name) return { issues_count: 0, prs_count: 0 };

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'ossium-App',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query($owner: String!, $name: String!) {
            repository(owner: $owner, name: $name) {
              issues(states: OPEN) { totalCount }
              pullRequests(states: OPEN) { totalCount }
            }
          }
        `,
        variables: { owner, name },
      }),
      cache: 'no-store',
    });

    if (!res.ok) {
      if (res.status === 403 || res.status === 401 || res.status === 429) {
        markGithubTokenFailure(token);
      }
      return { issues_count: 0, prs_count: 0 };
    }

    const body = (await res.json()) as {
      data?: {
        repository?: {
          issues?: { totalCount?: number };
          pullRequests?: { totalCount?: number };
        } | null;
      };
    };
    const node = body.data?.repository;
    return {
      issues_count: Number(node?.issues?.totalCount) || 0,
      prs_count: Number(node?.pullRequests?.totalCount) || 0,
    };
  } catch {
    return { issues_count: 0, prs_count: 0 };
  }
}

export async function GET() {
  const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];

  const token = getGithubTokens();

  if (!token) {
    return NextResponse.json(
      { error: 'No GitHub tokens available' },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(
      `https://api.github.com/search/repositories?q=created:>${sinceDate}&sort=stars&order=desc&per_page=50`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'ossium-App',
        },
        next: { revalidate: 60 * 60 * 6 },
      }
    );

    if (!res.ok) {
      // Mark token as failed if rate limited or unauthorized
      if (res.status === 403 || res.status === 401) {
        markGithubTokenFailure(token);
      }
      return NextResponse.json({ error: 'GitHub fetch error' }, { status: res.status });
    }

    const data = (await res.json()) as { items?: GhSearchRepo[]; [key: string]: unknown };
    const items = Array.isArray(data.items) ? data.items : [];

    // Enrich each trending repo with total issues + PRs (cached with the route revalidate)
    const enriched: EnrichedRepo[] = await mapPool(
      items,
      ENRICH_CONCURRENCY,
      async (repo) => {
        const fullName =
          typeof repo.full_name === 'string'
            ? repo.full_name
            : repo.owner?.login && repo.name
              ? `${repo.owner.login}/${repo.name}`
              : '';
        const enrichToken = getGithubTokens() || token;
        const counts = fullName
          ? await fetchIssuePrCounts(fullName, enrichToken)
          : { issues_count: 0, prs_count: 0 };
        return {
          ...repo,
          issues_count: counts.issues_count,
          prs_count: counts.prs_count,
        };
      }
    );

    const response = NextResponse.json({ ...data, items: enriched });

    response.headers.set('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate');

    return response;
  } catch (err) {
    console.error('GitHub fetch failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
