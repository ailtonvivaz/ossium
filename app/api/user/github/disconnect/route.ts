import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { account, user, userStats } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { deleteCache } from '@/lib/cache';

const PROFILE_CACHE_PREFIX = 'user:profile:';

/**
 * Disconnect GitHub for app features (leaderboard, sync, bot, claims).
 * Clears profile flags + stats and drops API tokens.
 * Keeps the github account row only when it is the sole login method
 * (so Better Auth sign-in still works); otherwise removes the row.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const [existing] = await db
      .select({
        githubUsername: user.githubUsername,
      })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    const previousUsername = existing?.githubUsername || null;

    // 1) Clear app-level GitHub fields
    await db
      .update(user)
      .set({
        githubUsername: null,
        githubConnected: false,
        lastGithubSync: null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, userId));

    // 2) OAuth account row: remove if they have another login; else keep row but strip tokens
    const accounts = await db
      .select({
        id: account.id,
        providerId: account.providerId,
      })
      .from(account)
      .where(eq(account.userId, userId));

    const hasOtherLogin = accounts.some((a) => a.providerId !== 'github');
    const githubAccounts = accounts.filter((a) => a.providerId === 'github');

    if (githubAccounts.length > 0) {
      if (hasOtherLogin) {
        await db
          .delete(account)
          .where(
            and(eq(account.userId, userId), eq(account.providerId, 'github')),
          );
      } else {
        // Sole login method — do not delete the row (would break GitHub sign-in).
        // Strip tokens so auto-connect / API calls cannot use a "disconnected" link.
        await Promise.all(
          githubAccounts.map(async (gh) => {
            await db
              .update(account)
              .set({
                accessToken: null,
                refreshToken: null,
                idToken: null,
                scope: null,
                updatedAt: new Date(),
              })
              .where(eq(account.id, gh.id));
          }),
        );
      }
    }

    // 3) Leaderboard / contribution stats
    await db.delete(userStats).where(eq(userStats.userId, userId));

    // 4) Bust profile cache (this was why UI still showed username + stats)
    await deleteCache(`${PROFILE_CACHE_PREFIX}${userId}`);
    if (previousUsername) {
      await deleteCache(`${PROFILE_CACHE_PREFIX}github:${previousUsername}`);
    }

    return NextResponse.json({
      success: true,
      message: 'GitHub account disconnected successfully',
      githubConnected: false,
      githubUsername: null,
    });
  } catch (error) {
    console.error('Error disconnecting GitHub:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect GitHub account' },
      { status: 500 },
    );
  }
}
