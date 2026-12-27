// app/api/contributor/[username]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { contributor, user } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getGithubTokens } from '@/lib/github/tokens';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;

    if (!username) {
      return NextResponse.json({ error: 'Username required' }, { status: 400 });
    }

    // 1. Check if this GitHub username is registered on your platform
    const dbUser = await db
      .select({
        id: user.id,
        githubConnected: user.githubConnected,
        githubUsername: user.githubUsername,
      })
      .from(user)
      .where(eq(user.githubUsername, username))
      .limit(1);

    const isRegistered = dbUser.length > 0;
    const githubConnected = isRegistered ? dbUser[0].githubConnected : false;

    // 2. Always try to get from your contributor table first (cached profile)
    const [dbContributor] = await db
      .select()
      .from(contributor)
      .where(eq(contributor.githubUsername, username))
      .limit(1);

    if (!dbContributor) {
      return NextResponse.json({ error: 'Contributor not found' }, { status: 404 });
    }

    // 3. Only fetch fresh GitHub data if:
    //    - User is registered on your platform
    //    - AND has GitHub connected
    if (isRegistered && githubConnected) {
      const token = getGithubTokens();

      try {
        // Fetch recent public events
        const eventsRes = await fetch(
          `https://api.github.com/users/${username}/events/public?per_page=30`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/vnd.github+json',
            },
            next: { revalidate: 600 }, // 10 min cache
          }
        );

        interface GithubEvent {
          id: string;
          type: string;
          repo?: { name: string };
          created_at: string;
          payload: {
            action?: string;
            pull_request?: { number?: number; title?: string };
            issue?: { number?: number; title?: string };
          };
        }

        const recentActivity = eventsRes.ok
          ? ((await eventsRes.json()) as GithubEvent[]).map((event: GithubEvent) => ({
              id: event.id,
              type: event.type,
              repo: event.repo?.name,
              createdAt: event.created_at,
              payload: {
                action: event.payload?.action,
                prNumber: event.payload?.pull_request?.number,
                prTitle: event.payload?.pull_request?.title,
                issueNumber: event.payload?.issue?.number,
                issueTitle: event.payload?.issue?.title,
              },
            }))
          : [];

        // Fetch recent repos
        const reposRes = await fetch(
          `https://api.github.com/users/${username}/repos?per_page=10&sort=updated`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/vnd.github+json',
            },
            next: { revalidate: 3600 },
          }
        );

        interface GithubRepo {
          name: string;
          full_name: string;
          description: string | null;
          html_url: string;
          language: string | null;
          stargazers_count: number;
          forks_count: number;
          updated_at: string;
        }

        const repositories = reposRes.ok
          ? (await reposRes.json() as GithubRepo[]).map((repo: GithubRepo) => ({
              name: repo.name,
              fullName: repo.full_name,
              description: repo.description || null,
              url: repo.html_url,
              language: repo.language,
              stars: repo.stargazers_count,
              forks: repo.forks_count,
              updatedAt: repo.updated_at,
            }))
          : [];

        return NextResponse.json({
          contributor: dbContributor,
          recentActivity,
          repositories,
          _source: 'github_live', // optional debug
        });
      } catch (githubError) {
        console.warn(`GitHub fetch failed for ${username}, falling back to cache`, githubError);
        // Fall through to cached data below
      }
    }

    // 4. Fallback: return only cached contributor data (no live GitHub activity)
    return NextResponse.json({
      contributor: dbContributor,
      recentActivity: [],
      repositories: [],
      _source: 'cache_only',
    });
  } catch (error) {
    console.error('Error in contributor API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}