import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';

// Handle GitHub OAuth callback and save GitHub username
// This route handles both:
// 1. Users who sign in with GitHub directly (auto-connect)
// 2. Google users who link their GitHub account (manual connect)
export async function GET(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.redirect(new URL('/auth', request.url));
        }

        // Get GitHub account info from the session/accounts
        const accounts = await db.query.account.findMany({
            where: (account, { eq }) => eq(account.userId, session.user.id)
        });

        const githubAccount = accounts.find(acc => acc.providerId === 'github');

        if (githubAccount) {
            // Fetch GitHub username using the access token
            const githubToken = githubAccount.accessToken;

            if (githubToken) {
                const githubResponse = await fetch('https://api.github.com/user', {
                    headers: {
                        'Authorization': `Bearer ${githubToken}`,
                        'Accept': 'application/vnd.github.v3+json'
                    }
                });

                if (githubResponse.ok) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const githubData: any = await githubResponse.json();

                    // Update user with GitHub username and mark as connected
                    await db.update(user)
                        .set({
                            githubUsername: githubData.login,
                            githubConnected: true,
                            lastGithubSync: new Date(),
                            updatedAt: new Date()
                        })
                        .where(eq(user.id, session.user.id));

                    console.log(`GitHub connected for user ${session.user.id}: ${githubData.login}`);

                    // Redirect to settings with success message
                    return NextResponse.redirect(new URL('/home/settings?github=connected', request.url));
                }
            }
        }

        // If we couldn't get GitHub info, redirect to settings anyway
        return NextResponse.redirect(new URL('/home/settings?github=error', request.url));
    } catch (error) {
        console.error('GitHub callback error:', error);
        return NextResponse.redirect(new URL('/home/settings?github=error', request.url));
    }
}
