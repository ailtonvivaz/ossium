import { NextRequest } from 'next/server';
import { handleGithubConnectCallback } from '@/lib/github/connect';

/**
 * Callback for a *dedicated* connect OAuth App
 * (GITHUB_CONNECT_CLIENT_ID / SECRET).
 * Authorization callback URL on that app must be exactly this path.
 */
export async function GET(request: NextRequest) {
  return handleGithubConnectCallback(request);
}
