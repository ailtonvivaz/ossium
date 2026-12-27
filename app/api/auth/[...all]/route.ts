import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';
import { NextRequest, NextResponse } from 'next/server';
import {
  handleGithubConnectCallback,
  isGithubConnectCallback,
} from '@/lib/github/connect';

const { GET: authGet, POST: authPost } = toNextJsHandler(auth);

/**
 * GET: If this is Settings → Connect OAuth returning to the shared Better Auth
 * callback URL, finish connect without creating a session. Otherwise Better Auth.
 */
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ all: string[] }> }
) {
  const params = await ctx.params;
  const segments = params.all ?? [];
  const isGithubCallback =
    segments.length >= 2 &&
    segments[0] === 'callback' &&
    segments[1] === 'github';

  if (isGithubCallback && isGithubConnectCallback(request)) {
    console.info(
      '[auth] GitHub OAuth callback handled as settings connect (no session swap)'
    );
    return handleGithubConnectCallback(request);
  }

  return authGet(request);
}

/**
 * Intercept Better Auth social sign-in when the intent is "Connect GitHub" from
 * settings. Old/cached clients still call signIn.social({ callbackURL: settings... })
 * which *replaces* the Google session with a GitHub user.
 */
export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ all: string[] }> }
) {
  const params = await ctx.params;
  const segments = params.all ?? [];
  const isSignInSocial =
    segments.length >= 2 &&
    segments[0] === 'sign-in' &&
    segments[1] === 'social';
  const isLinkSocial =
    segments.length >= 1 && segments[0] === 'link-social';

  if (isSignInSocial || isLinkSocial) {
    try {
      const body = await request.clone().json();
      const provider = String(body?.provider || '');
      const callbackURL = String(body?.callbackURL || '');
      const isSettingsConnect =
        provider === 'github' &&
        (callbackURL.includes('/home/settings') ||
          callbackURL.includes('github=linked') ||
          callbackURL.includes('github=connected'));

      if (isSettingsConnect) {
        const base =
          process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
          request.nextUrl.origin;
        const connectUrl = `${base}/api/user/github/connect`;
        console.warn(
          '[auth] Blocked GitHub social sign-in used as settings connect; redirecting to standalone OAuth',
          { callbackURL, path: segments.join('/') }
        );
        return NextResponse.json({ url: connectUrl, redirect: true });
      }
    } catch {
      // fall through
    }
  }

  return authPost(request);
}
