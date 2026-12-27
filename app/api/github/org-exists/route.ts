import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redis } from '@/lib/redis';
import { getGithubTokens } from '@/lib/github/tokens';

const GITHUB_API = 'https://api.github.com';

export async function GET(request: Request) {
  try {
    // Authentication check
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // User-scoped rate limiting: 10 checks per minute per user
    const rateLimitKey = `org-exists:${session.user.id}`;
    const rateLimitTTL = 60; // 1 minute
    const maxRequests = 10;

    const [count] = await redis.incrementWindow(rateLimitKey, rateLimitTTL);

    if (count > maxRequests) {
      const ttl = await redis.ttl(rateLimitKey);
      return NextResponse.json(
        {
          error: 'Rate limit exceeded',
          message: `You can only check ${maxRequests} organizations per minute. Please wait ${ttl} seconds.`,
          retryAfter: ttl,
          remaining: 0
        },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const input = searchParams.get('name');

    if (!input) {
      return NextResponse.json(
        { error: 'Owner or owner/repo is required' },
        { status: 400 }
      );
    }

    const [owner, repo] = input.split('/');

    const requestHeaders: HeadersInit = {
      Accept: 'application/vnd.github+json',
    };

    // Add Authorization header if GITHUB_TOKEN is available
    const token = getGithubTokens();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    } else {
      console.warn('[org-exists] GITHUB_TOKEN not set - using unauthenticated requests (60 req/hr limit)');
    }

    // 1️⃣ Check if owner exists (user OR org)
    let ownerRes = await fetch(`${GITHUB_API}/users/${owner}`, {
      headers: requestHeaders,
      cache: 'no-store',
    });

    // If we get 401 with token, retry without authentication
    if (ownerRes.status === 401 && token) {
      console.warn('[org-exists] Invalid GITHUB_TOKEN, retrying without authentication');
      delete requestHeaders.Authorization;
      ownerRes = await fetch(`${GITHUB_API}/users/${owner}`, {
        headers: requestHeaders,
        cache: 'no-store',
      });
    }

    if (ownerRes.status === 404) {
      return NextResponse.json({
        ownerExists: false,
        repoExists: false,
      });
    }

    if (!ownerRes.ok) {
      const errorText = await ownerRes.text();
      console.error(`[org-exists] GitHub API error for ${owner}:`, ownerRes.status, errorText);
      return NextResponse.json(
        { error: 'GitHub owner lookup failed', details: ownerRes.statusText },
        { status: 502 }
      );
    }

    // If only owner is provided
    if (!repo) {
      return NextResponse.json({
        ownerExists: true,
      });
    }

    // 2️⃣ Check if repo exists
    let repoRes = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}`,
      {
        headers: requestHeaders,
        cache: 'no-store',
      }
    );

    // If we get 401 with token, retry without authentication
    if (repoRes.status === 401 && requestHeaders.Authorization) {
      console.warn('[org-exists] Invalid GITHUB_TOKEN for repo check, retrying without authentication');
      delete requestHeaders.Authorization;
      repoRes = await fetch(
        `${GITHUB_API}/repos/${owner}/${repo}`,
        {
          headers: requestHeaders,
          cache: 'no-store',
        }
      );
    }

    if (repoRes.status === 404) {
      return NextResponse.json({
        ownerExists: true,
        repoExists: false,
      });
    }

    if (!repoRes.ok) {
      return NextResponse.json(
        { error: 'GitHub repo lookup failed' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ownerExists: true,
      repoExists: true,
    });
  } catch (error) {
    console.error('GitHub validation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
