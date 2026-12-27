import { NextResponse } from 'next/server';
import { getGithubTokens, markGithubTokenFailure } from '@/lib/github/tokens';
import { sanitizeInput } from '@/lib/security';
import { getOptimizedCache, setOptimizedCache } from '@/lib/redis';

/** Per-repo GitHub payload cache — 6 hours */
const REPO_CACHE_TTL = 60 * 60 * 6;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawRepo = searchParams.get('repo');

  if (!rawRepo) {
    return NextResponse.json({ error: 'Missing repo name' }, { status: 400 });
  }

  // Sanitize and validate repo name
  const repo = sanitizeInput(rawRepo);
  
  // Validate repo format (owner/repo)
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return NextResponse.json({ error: 'Invalid repo format' }, { status: 400 });
  }

  const cacheKey = `github:overview:v1:${repo}`;
  const cached = await getOptimizedCache<Record<string, unknown>>(cacheKey);
  if (cached) {
    const response = NextResponse.json(cached);
    response.headers.set('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate');
    response.headers.set('X-Cache', 'HIT');
    return response;
  }

  const token = getGithubTokens();
  
  if (!token) {
    return NextResponse.json(
      { error: 'No GitHub tokens available' },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'User-Agent': 'ossium-App',
      },
      next: { revalidate: REPO_CACHE_TTL },
    });

    if (!res.ok) {
      // Mark token as failed if rate limited or unauthorized
      if (res.status === 403 || res.status === 401) {
        markGithubTokenFailure(token);
      }
      return NextResponse.json({ error: 'GitHub fetch error' }, { status: res.status });
    }

    const data = await res.json();
    setOptimizedCache(cacheKey, data, REPO_CACHE_TTL).catch(() => {});

    const response = NextResponse.json(data);
    response.headers.set('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate');
    response.headers.set('X-Cache', 'MISS');

    return response;
  } catch (err) {
    console.error('GitHub fetch failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
