import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';
import { getGithubTokens } from '@/lib/github/tokens';
import { getSession } from '@/lib/session';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

interface GitHubPR {
    number: number;
    title: string;
    state: string;
    html_url: string;
    created_at: string;
    updated_at: string;
    merged_at: string | null;
    repository_url: string;
    user: {
        login: string;
        avatar_url: string;
    };
}

interface GitHubIssue {
    number: number;
    title: string;
    state: string;
    html_url: string;
    created_at: string;
    updated_at: string;
    closed_at: string | null;
    repository_url: string;
    user: {
        login: string;
        avatar_url: string;
    };
}

// GET - Fetch user's GitHub PRs and Issues
export async function GET() {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        // Get user data
        const [userData] = await db
            .select()
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        if (!userData || !userData.githubUsername) {
            return NextResponse.json({
                prs: [],
                issues: [],
                message: 'GitHub account not connected'
            });
        }

        // Get GitHub token
        const token = getGithubTokens();
        if (!token) {
            return NextResponse.json({
                prs: [],
                issues: [],
                message: 'Unable to fetch GitHub data'
            });
        }

        const headers = {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'ossium-App'
        };

        // Fetch user's PRs
        const prsResponse = await fetch(
            `https://api.github.com/search/issues?q=author:${userData.githubUsername}+type:pr&per_page=20&sort=updated&order=desc`,
            { headers, next: { revalidate: 300 } } // Cache for 5 minutes
        );

        // Fetch user's issues
        const issuesResponse = await fetch(
            `https://api.github.com/search/issues?q=author:${userData.githubUsername}+type:issue&per_page=20&sort=updated&order=desc`,
            { headers, next: { revalidate: 300 } }
        );

        const prsData = prsResponse.ok ? await prsResponse.json() : { items: [] };
        const issuesData = issuesResponse.ok ? await issuesResponse.json() : { items: [] };

        // Format PRs
        const prs = (prsData.items || []).map((pr: GitHubPR) => {
            const repoUrl = pr.repository_url.replace('https://api.github.com/repos/', '');
            const [owner, repo] = repoUrl.split('/');

            return {
                id: `gh-pr-${pr.number}-${repoUrl.replace('/', '-')}`,
                title: pr.title,
                state: pr.merged_at ? 'merged' : pr.state,
                repoOwner: owner,
                repoName: repo,
                prNumber: pr.number,
                authorAvatar: pr.user.avatar_url,
                url: pr.html_url,
                updatedAt: pr.updated_at,
                createdAt: pr.created_at,
            };
        });

        // Format Issues
        const issues = (issuesData.items || []).map((issue: GitHubIssue) => {
            const repoUrl = issue.repository_url.replace('https://api.github.com/repos/', '');
            const [owner, repo] = repoUrl.split('/');

            return {
                id: `gh-issue-${issue.number}-${repoUrl.replace('/', '-')}`,
                title: issue.title,
                state: issue.state,
                repoOwner: owner,
                repoName: repo,
                issueNumber: issue.number,
                authorAvatar: issue.user.avatar_url,
                url: issue.html_url,
                updatedAt: issue.updated_at,
                createdAt: issue.created_at,
            };
        });

        return NextResponse.json({ prs, issues });
    } catch (error) {
        console.error('Error fetching GitHub activity:', error);
        return NextResponse.json({
            prs: [],
            issues: [],
            error: 'Failed to fetch GitHub activity'
        }, { status: 500 });
    }
}
