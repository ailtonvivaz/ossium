import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { account, user } from '@/lib/db/schema';
import { migrateGithubIdentityToUser } from '@/lib/claims';

/**
 * Standalone GitHub OAuth for Settings → Connect (identity only).
 * Never creates/replaces an ossium session.
 *
 * Callback URL strategy (GitHub OAuth Apps allow only ONE callback):
 * - Shared app (GITHUB_CLIENT_ID only): reuse Better Auth's registered URL
 *   `/api/auth/callback/github` and intercept when our connect cookie is set.
 * - Dedicated app (GITHUB_CONNECT_*): `/api/user/github/oauth/callback`
 *   — that URL must be set on that OAuth App in GitHub settings.
 */

const STATE_COOKIE = 'ossium_github_connect_state';
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export type GithubConnectState = {
  userId: string;
  nonce: string;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error('BETTER_AUTH_SECRET not set');
  return secret;
}

function getAppBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_APP_URL;
  if (!base) throw new Error('NEXT_PUBLIC_APP_URL not set');
  return base.replace(/\/$/, '');
}

export function getGithubConnectCredentials(): {
  clientId: string;
  clientSecret: string;
  usingDedicatedApp: boolean;
} {
  const connectId = process.env.GITHUB_CONNECT_CLIENT_ID;
  const connectSecret = process.env.GITHUB_CONNECT_CLIENT_SECRET;
  if (connectId && connectSecret) {
    return {
      clientId: connectId,
      clientSecret: connectSecret,
      usingDedicatedApp: true,
    };
  }
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('GitHub OAuth credentials not configured');
  }
  return { clientId, clientSecret, usingDedicatedApp: false };
}

/**
 * Must match the OAuth App's "Authorization callback URL" on GitHub.
 * Shared app → Better Auth path. Dedicated app → our connect path.
 */
export function getGithubConnectRedirectUri(): string {
  const base = getAppBaseUrl();
  const { usingDedicatedApp } = getGithubConnectCredentials();
  if (usingDedicatedApp) {
    return `${base}/api/user/github/oauth/callback`;
  }
  // Same registered URL as Better Auth GitHub login
  return `${base}/api/auth/callback/github`;
}

export function signGithubConnectState(userId: string): string {
  const payload: GithubConnectState = {
    userId,
    nonce: randomBytes(16).toString('hex'),
    exp: Date.now() + STATE_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyGithubConnectState(state: string): GithubConnectState | null {
  const [body, sig] = state.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', getSecret()).update(body).digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const data = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as GithubConnectState;
    if (!data?.userId || !data?.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function githubConnectStateCookieOptions(maxAgeSeconds = 600) {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export { STATE_COOKIE as GITHUB_CONNECT_STATE_COOKIE };

/** True when this request is our settings-connect OAuth (not Better Auth login). */
export function isGithubConnectCallback(request: NextRequest): boolean {
  const cookieState = request.cookies.get(STATE_COOKIE)?.value;
  const stateParam = request.nextUrl.searchParams.get('state');
  if (!cookieState || !stateParam || cookieState !== stateParam) return false;
  return verifyGithubConnectState(stateParam) !== null;
}

/** Build GitHub authorize URL (read identity only — does not log into ossium). */
export function buildGithubAuthorizeUrl(state: string): string {
  const { clientId } = getGithubConnectCredentials();
  const redirectUri = getGithubConnectRedirectUri();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    // read:user = identity
    // public_repo = public repo write (claims admin check, Selfbot webhooks + comments)
    // read:org = list orgs so Selfbot install picker includes org repos you admin
    // Private repos still need full `repo` when installing on private org/personal repos.
    scope: 'read:user public_repo read:org',
    state,
    allow_signup: 'false',
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeGithubCode(code: string): Promise<{
  access_token: string;
  scope?: string;
  token_type?: string;
}> {
  const { clientId, clientSecret } = getGithubConnectCredentials();
  const redirectUri = getGithubConnectRedirectUri();

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'ossium-App',
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GitHub token exchange failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
    scope?: string;
    token_type?: string;
  };

  if (!data.access_token) {
    throw new Error(
      data.error_description || data.error || 'No access_token from GitHub'
    );
  }

  return {
    access_token: data.access_token,
    scope: data.scope,
    token_type: data.token_type,
  };
}

export async function fetchGithubUser(accessToken: string): Promise<{
  id: number;
  login: string;
}> {
  const res = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ossium-App',
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`GitHub /user failed: ${res.status}`);
  }
  const data = (await res.json()) as { id?: number; login?: string };
  if (!data.id || !data.login) {
    throw new Error('GitHub user response missing id/login');
  }
  return { id: data.id, login: data.login };
}

function redirectSettings(request: NextRequest, github: string, extra?: string) {
  const url = new URL('/home/settings', request.url);
  url.searchParams.set('github', github);
  if (extra) url.searchParams.set('reason', extra);
  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, '', {
    ...githubConnectStateCookieOptions(0),
    maxAge: 0,
  });
  return res;
}

/**
 * Finish connect after GitHub redirects back with ?code=&state=
 * Safe to call from either callback path.
 */
export async function handleGithubConnectCallback(
  request: NextRequest
): Promise<NextResponse> {
  try {
    const code = request.nextUrl.searchParams.get('code');
    const stateParam = request.nextUrl.searchParams.get('state');
    const oauthError = request.nextUrl.searchParams.get('error');

    if (oauthError) {
      console.warn('GitHub connect denied/error:', oauthError);
      return redirectSettings(request, 'error', oauthError);
    }

    if (!code || !stateParam) {
      return redirectSettings(request, 'error', 'missing_code_or_state');
    }

    const cookieState = request.cookies.get(STATE_COOKIE)?.value;
    if (!cookieState || cookieState !== stateParam) {
      return redirectSettings(request, 'error', 'invalid_state');
    }

    const state = verifyGithubConnectState(stateParam);
    if (!state) {
      return redirectSettings(request, 'error', 'expired_state');
    }

    const { userId } = state;

    const [existingUser] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);
    if (!existingUser) {
      return redirectSettings(request, 'error', 'user_not_found');
    }

    const token = await exchangeGithubCode(code);
    const gh = await fetchGithubUser(token.access_token);
    const githubAccountId = String(gh.id);
    const githubUsername = gh.login;

    // If this GitHub was on another ossium user (or claims live there), pull
    // identity + claims onto the current session user. You just proved control
    // of the GitHub account via OAuth.
    const migration = await migrateGithubIdentityToUser({
      toUserId: userId,
      githubUsername,
      githubAccountId,
    });
    if (migration.transferredClaims > 0) {
      console.info(
        `[github-connect] moved ${migration.transferredClaims} claim(s) to user=${userId}`
      );
    }

    const now = new Date();

    const [existingGithub] = await db
      .select()
      .from(account)
      .where(
        and(eq(account.userId, userId), eq(account.providerId, 'github'))
      )
      .limit(1);

    if (existingGithub) {
      await db
        .update(account)
        .set({
          accountId: githubAccountId,
          accessToken: token.access_token,
          scope: token.scope ?? 'read:user public_repo read:org',
          updatedAt: now,
        })
        .where(eq(account.id, existingGithub.id));
    } else {
      await db.insert(account).values({
        id: randomUUID(),
        accountId: githubAccountId,
        providerId: 'github',
        userId,
        accessToken: token.access_token,
        scope: token.scope ?? 'read:user public_repo read:org',
        createdAt: now,
        updatedAt: now,
      });
    }

    await db
      .update(user)
      .set({
        githubUsername,
        githubConnected: true,
        lastGithubSync: now,
        updatedAt: now,
      })
      .where(eq(user.id, userId));

    // Profile GET is Redis-cached — bust so Settings shows connected immediately
    try {
      const { deleteCache } = await import('@/lib/cache');
      await deleteCache(`user:profile:${userId}`);
      await deleteCache(`user:profile:github:${githubUsername}`);
    } catch {
      /* non-fatal */
    }

    console.log(
      `GitHub connected (standalone OAuth) user=${userId} @${githubUsername}` +
        (migration.transferredClaims
          ? ` (migrated ${migration.transferredClaims} claims)`
          : '')
    );

    return redirectSettings(request, 'connected');
  } catch (error) {
    console.error('GitHub connect callback error:', error);
    return redirectSettings(request, 'error', 'callback_failed');
  }
}
