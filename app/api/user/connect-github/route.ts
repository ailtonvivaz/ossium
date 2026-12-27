import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, account } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { deleteCache } from '@/lib/cache';

export async function POST(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get user's GitHub account info from the accounts table
        const [githubAccount] = await db
            .select()
            .from(account)
            .where(
                and(
                    eq(account.userId, session.user.id),
                    eq(account.providerId, 'github')
                )
            )
            .limit(1);

        if (!githubAccount) {
            return NextResponse.json(
                { error: 'No GitHub account linked. Please sign in with GitHub first.' },
                { status: 404 }
            );
        }

        // Fetch GitHub username from GitHub API using the access token
        const githubToken = githubAccount.accessToken;

        if (!githubToken) {
            // Disconnect clears tokens; user must re-authorize via Connect GitHub OAuth
            return NextResponse.json(
                {
                    error:
                        'GitHub was disconnected. Use “Verify GitHub account” to reconnect with OAuth.',
                },
                { status: 404 }
            );
        }

        // Fetch user data from GitHub API
        const githubResponse = await fetch('https://api.github.com/user', {
            headers: {
                'Authorization': `Bearer ${githubToken}`,
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'ossium-App'
            }
        });

        if (!githubResponse.ok) {
            console.error('GitHub API error:', await githubResponse.text());
            return NextResponse.json(
                { error: 'Failed to fetch GitHub user data' },
                { status: 500 }
            );
        }

        const githubData = await githubResponse.json();
        const githubUsername = githubData.login;

        if (!githubUsername) {
            return NextResponse.json(
                { error: 'Could not retrieve GitHub username' },
                { status: 500 }
            );
        }

        // Update user table with GitHub connection info
        await db
            .update(user)
            .set({
                githubUsername,
                githubConnected: true,
                lastGithubSync: new Date(),
                updatedAt: new Date(),
            })
            .where(eq(user.id, session.user.id));

        await deleteCache(`user:profile:${session.user.id}`);
        await deleteCache(`user:profile:github:${githubUsername}`);

        console.log(`GitHub connected for user ${session.user.id}: ${githubUsername}`);

        return NextResponse.json({
            success: true,
            githubUsername,
            message: 'GitHub account connected successfully'
        });
    } catch (error) {
        console.error('Error connecting GitHub:', error);
        return NextResponse.json(
            { error: 'Failed to connect GitHub account' },
            { status: 500 }
        );
    }
}
