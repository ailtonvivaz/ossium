import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  GITHUB_CONNECT_STATE_COOKIE,
  buildGithubAuthorizeUrl,
  githubConnectStateCookieOptions,
  signGithubConnectState,
} from '@/lib/github/connect';

/**
 * Start GitHub connect (not login).
 * Requires an existing ossium session (e.g. Google). Redirects to GitHub OAuth;
 * callback attaches username/token to that same user and never creates a session.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user?.id) {
      return NextResponse.redirect(new URL('/auth', request.url));
    }

    const state = signGithubConnectState(session.user.id);
    const authorizeUrl = buildGithubAuthorizeUrl(state);

    const response = NextResponse.redirect(authorizeUrl);
    response.cookies.set(
      GITHUB_CONNECT_STATE_COOKIE,
      state,
      githubConnectStateCookieOptions()
    );
    return response;
  } catch (error) {
    console.error('GitHub connect start error:', error);
    return NextResponse.redirect(
      new URL('/home/settings?github=error', request.url)
    );
  }
}
