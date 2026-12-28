import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, userStats, trackedPr, trackedIssue } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { getGithubTokens } from '@/lib/github/tokens';
import { randomUUID } from 'crypto';
import { validatePRForLeaderboard, fetchRepoData } from '@/lib/utils/pr-validation';
import { deleteCache } from '@/lib/cache';

interface GitHubPR {
    number: number;
    state: string;
    title: string;
    html_url: string;
    created_at: string;
    merged_at: string | null;
    additions: number;
    deletions: number;
    commits: number;
    changed_files?: number;
    labels?: Array<{ name: string }>;
    user?: {
        login: string;
        avatar_url: string;
    } | null;
}

interface GitHubIssue {
    number: number;
    state: string;
    title: string;
    html_url: string;
    created_at: string;
    closed_at: string | null;
    comments?: number;
    labels?: Array<{ name: string }>;
    user?: {
        login: string;
        avatar_url: string;
    } | null;
}

async function mapWithConcurrency<T, R>(
    items: readonly T[],
    concurrency: number,
    mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> {
    const results = new Array<R>(items.length);
    let nextIndex = 0;

    const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
        while (true) {
            const index = nextIndex++;
            if (index >= items.length) return;
            results[index] = await mapper(items[index]!, index);
        }
    });

    await Promise.all(workers);
    return results;
}

function logSyncError(operation: string, error: unknown): string {
    const errorId = randomUUID();
    const cause = error instanceof Error && error.cause instanceof Error
        ? error.cause
        : null;
    const causeCode = cause && 'code' in cause && typeof cause.code === 'string'
        ? cause.code
        : undefined;

    // Drizzle's wrapped error includes SQL and bound parameters. Keep logs
    // limited to safe metadata so account IDs and query values are not exposed.
    console.error(`GitHub sync ${operation} failed`, {
        errorId,
        errorName: error instanceof Error ? error.name : 'UnknownError',
        causeName: cause?.name,
        causeCode,
    });
    return errorId;
}

async function fetchGitHubData(username: string, tokens: string[]) {
    const token = tokens[0];
    const headers = {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'ossium-App'
    };

    // Fetch user's PRs (created by them)
    const [prsResponse, issuesResponse] = await Promise.all([
        fetch(
            `https://api.github.com/search/issues?q=author:${username}+type:pr&per_page=100&sort=created&order=desc`,
            { headers, signal: AbortSignal.timeout(15_000) }
        ),
        fetch(
            `https://api.github.com/search/issues?q=author:${username}+type:issue&per_page=100&sort=created&order=desc`,
            { headers, signal: AbortSignal.timeout(15_000) }
        ),
    ]);

    if (!prsResponse.ok) {
        throw new Error(`GitHub API error: ${prsResponse.statusText}`);
    }
    if (!issuesResponse.ok) {
        throw new Error(`GitHub API error: ${issuesResponse.statusText}`);
    }

    const [prsData, issuesData] = await Promise.all([
        prsResponse.json() as Promise<{ items?: Array<{ pull_request?: { url?: string } }> }>,
        issuesResponse.json() as Promise<{ items?: Array<{
            number: number;
            state: string;
            title: string;
            html_url: string;
            created_at: string;
            closed_at: string | null;
            comments?: number;
            labels?: Array<{ name: string }>;
            user?: GitHubIssue['user'];
        }> }>,
    ]);
    const prItems = prsData.items || [];

    // Fetch details concurrently but cap fanout to keep syncs quick without
    // exhausting GitHub's API rate limit.
    const detailedPRResults: Array<GitHubPR | null> = await mapWithConcurrency(prItems.slice(0, 50), 8, async (pr): Promise<GitHubPR | null> => {
        const prUrl = pr.pull_request?.url;
        if (!prUrl) return null;
        const prResponse = await fetch(prUrl, { headers, signal: AbortSignal.timeout(15_000) });
        if (!prResponse.ok) return null;

        const prDetail = await prResponse.json() as {
            number: number;
            state: string;
            title: string;
            html_url: string;
            created_at: string;
            merged_at: string | null;
            additions?: number;
            deletions?: number;
            commits?: number;
            changed_files?: number;
            labels?: Array<{ name: string }>;
            user?: GitHubPR['user'];
        };
        return {
            number: prDetail.number,
            state: prDetail.state,
            title: prDetail.title,
            html_url: prDetail.html_url,
            created_at: prDetail.created_at,
            merged_at: prDetail.merged_at,
            additions: prDetail.additions || 0,
            deletions: prDetail.deletions || 0,
            commits: prDetail.commits || 0,
            changed_files: prDetail.changed_files || 0,
            labels: prDetail.labels || [],
            user: prDetail.user || null
        } satisfies GitHubPR;
    });
    const detailedPRs = detailedPRResults.filter((pr): pr is GitHubPR => pr !== null);

    const issues: GitHubIssue[] = (issuesData.items || []).map((issue: {
        number: number;
        state: string;
        title: string;
        html_url: string;
        created_at: string;
        closed_at: string | null;
        comments?: number;
        labels?: Array<{ name: string }>;
        user?: GitHubIssue['user'];
    }) => ({
        number: issue.number,
        state: issue.state,
        title: issue.title,
        html_url: issue.html_url,
        created_at: issue.created_at,
        closed_at: issue.closed_at,
        comments: issue.comments || 0,
        labels: issue.labels || [],
        user: issue.user || null
    }));

    return { prs: detailedPRs, issues };
}

async function calculateStats(prs: GitHubPR[], issues: GitHubIssue[], userId: string) {
    // Get all PRs from database to check validation status
    // IMPORTANT: Only include PRs from GitHub profile sync (isCreatedByUser = false)
    // Exclude manually tracked dashboard PRs (isCreatedByUser = true) from leaderboard
    const allUserPRs = await db
        .select({
            prNumber: trackedPr.prNumber,
            repoOwner: trackedPr.repoOwner,
            repoName: trackedPr.repoName,
            isValidForLeaderboard: trackedPr.isValidForLeaderboard,
            state: trackedPr.state,
            additions: trackedPr.additions,
            deletions: trackedPr.deletions,
            isCreatedByUser: trackedPr.isCreatedByUser,
            // commits is not stored in trackedPr table
        })
        .from(trackedPr)
        .where(
            and(
                eq(trackedPr.userId, userId),
                eq(trackedPr.isCreatedByUser, false) // Only PRs from GitHub profile sync
            )
        );

    // Create a map for quick lookup
    const prValidationMap = new Map<string, boolean>();
    for (const dbPr of allUserPRs) {
        const key = `${dbPr.repoOwner}/${dbPr.repoName}#${dbPr.prNumber}`;
        prValidationMap.set(key, dbPr.isValidForLeaderboard || false);
    }

    // Calculate stats - for leaderboard, only count validated PRs
    const allMergedPRs = prs.filter(pr => pr.merged_at !== null);
    const validatedMergedPRs = allMergedPRs.filter(pr => {
        const prUrl = pr.html_url;
        const repoUrl = prUrl.replace('https://github.com/', '').split('/pull/')[0];
        const [repoOwner, repoName] = repoUrl.split('/');
        const key = `${repoOwner}/${repoName}#${pr.number}`;
        return prValidationMap.get(key) === true;
    });

    // Only count VALID open PRs for leaderboard
    const allOpenPRs = prs.filter(pr => pr.state === 'open');
    const validatedOpenPRs = allOpenPRs.filter(pr => {
        const prUrl = pr.html_url;
        const repoUrl = prUrl.replace('https://github.com/', '').split('/pull/')[0];
        const [repoOwner, repoName] = repoUrl.split('/');
        const key = `${repoOwner}/${repoName}#${pr.number}`;
        return prValidationMap.get(key) === true;
    });

    const mergedPRs = validatedMergedPRs.length; // Only validated merged PRs for leaderboard
    const openPRs = validatedOpenPRs.length; // Only validated open PRs for leaderboard
    const closedPRs = prs.filter(pr => pr.state === 'closed' && pr.merged_at === null).length;

    const closedIssues = issues.filter(issue => issue.state === 'closed').length;
    const openIssues = issues.filter(issue => issue.state === 'open').length;

    // For leaderboard stats, only count validated PRs
    const totalAdditions = validatedMergedPRs.reduce((sum, pr) => sum + pr.additions, 0);
    const totalDeletions = validatedMergedPRs.reduce((sum, pr) => sum + pr.deletions, 0);
    const totalCommits = validatedMergedPRs.reduce((sum, pr) => sum + pr.commits, 0);

    // Contribution score: ONLY validated PRs count for leaderboard
    // Merged valid PRs = 10 points, Open valid PRs = 3 points, Issues = 2/1 points
    const contributionScore = (mergedPRs * 10) + (openPRs * 3) + (closedIssues * 2) + (openIssues * 1);

    return {
        totalPRs: prs.length, // Total PRs (for dashboard)
        mergedPRs, // Only validated merged PRs (for leaderboard)
        openPRs,
        closedPRs,
        totalIssues: issues.length,
        closedIssues,
        openIssues,
        totalAdditions, // Only from validated PRs
        totalDeletions, // Only from validated PRs
        totalCommits, // Only from validated PRs
        contributionScore
    };
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get user data
        const [userData] = await db
            .select()
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        if (!userData) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (!userData.githubUsername) {
            return NextResponse.json(
                { error: 'GitHub username not connected. Please connect your GitHub account first.' },
                { status: 400 }
            );
        }

        // Get GitHub tokens
        const token = getGithubTokens();
        if (!token) {
            return NextResponse.json(
                { error: 'No GitHub tokens available for syncing' },
                { status: 503 }
            );
        }

        // Fetch data from GitHub
        const { prs, issues } = await fetchGitHubData(userData.githubUsername, [token]);

        const now = new Date();

        // Get user's recent PRs for pattern detection
        const recentPRs = await db
            .select({
                repoOwner: trackedPr.repoOwner,
                repoName: trackedPr.repoName,
                createdAt: trackedPr.createdAt,
                additions: trackedPr.additions,
                deletions: trackedPr.deletions,
            })
            .from(trackedPr)
            .where(eq(trackedPr.userId, session.user.id))
            .orderBy(desc(trackedPr.createdAt))
            .limit(50);

        // Repository metadata is used only for merged PR validation. Cache it
        // once per repository and fetch distinct repositories concurrently.
        const mergedRepositories = Array.from(new Set(prs
            .filter(pr => pr.merged_at)
            .map(pr => pr.html_url.replace('https://github.com/', '').split('/pull/')[0])
            .filter(repo => repo.includes('/'))));
        const repositoryData = new Map<string, Awaited<ReturnType<typeof fetchRepoData>>>();
        await mapWithConcurrency(mergedRepositories, 8, async (repo) => {
            const [repoOwner, repoName] = repo.split('/');
            if (repoOwner && repoName) {
                repositoryData.set(repo, await fetchRepoData(repoOwner, repoName, token));
            }
        });

        // Save PRs to trackedPr table
        for (const pr of prs) {
            try {
                if (!pr || !pr.html_url) {
                    console.warn('Skipping PR with missing html_url:', pr);
                    continue;
                }

                const prUrl = pr.html_url;
                const repoUrl = prUrl.replace('https://github.com/', '').split('/pull/')[0];
                if (!repoUrl || !repoUrl.includes('/')) {
                    console.warn('Skipping PR with invalid URL:', prUrl);
                    continue;
                }

                const [repoOwner, repoName] = repoUrl.split('/');
                if (!repoOwner || !repoName) {
                    console.warn('Skipping PR with invalid repo info:', repoUrl);
                    continue;
                }

                // Check if PR already exists
                const [existingPr] = await db
                    .select()
                    .from(trackedPr)
                    .where(
                        and(
                            eq(trackedPr.userId, session.user.id),
                            eq(trackedPr.prNumber, pr.number),
                            eq(trackedPr.repoOwner, repoOwner),
                            eq(trackedPr.repoName, repoName)
                        )
                    )
                    .limit(1);

                // Validate PR for leaderboard
                const repoData = repositoryData.get(`${repoOwner}/${repoName}`) || null;
                const validationResult = await validatePRForLeaderboard({
                    repoOwner,
                    repoName,
                    author: pr.user?.login || null,
                    additions: pr.additions || 0,
                    deletions: pr.deletions || 0,
                    changedFiles: pr.changed_files || 0,
                    commits: pr.commits || 0,
                    state: pr.merged_at ? 'merged' : pr.state,
                    mergedAt: pr.merged_at || null,
                    createdAt: pr.created_at || new Date().toISOString(),
                    title: pr.title || '',
                    userGithubUsername: userData.githubUsername || null,
                    repoData: repoData || undefined,
                    recentPRs: recentPRs && Array.isArray(recentPRs) ? recentPRs.map(rp => ({
                        repoOwner: rp.repoOwner || '',
                        repoName: rp.repoName || '',
                        createdAt: rp.createdAt || new Date(),
                        additions: rp.additions || 0,
                        deletions: rp.deletions || 0,
                    })) : [],
                });

                if (existingPr) {
                    // Update existing PR
                    await db
                        .update(trackedPr)
                        .set({
                            title: pr.title,
                            state: pr.merged_at ? 'merged' : pr.state,
                            additions: pr.additions,
                            deletions: pr.deletions,
                            changedFiles: pr.changed_files || null,
                            labels: pr.labels ? JSON.stringify(pr.labels.map(l => l.name)) : null,
                            author: pr.user?.login || null,
                            authorAvatar: pr.user?.avatar_url || null,
                            isValidForLeaderboard: validationResult.isValid,
                            invalidReason: validationResult.reason || null,
                            lastSyncedAt: now,
                            updatedAt: now,
                        })
                        .where(eq(trackedPr.id, existingPr.id));
                } else {
                    // Insert new PR
                    await db.insert(trackedPr).values({
                        id: randomUUID(),
                        userId: session.user.id,
                        organizationId: null,
                        prNumber: pr.number,
                        repoOwner,
                        repoName,
                        title: pr.title,
                        state: pr.merged_at ? 'merged' : pr.state,
                        url: pr.html_url,
                        customName: null,
                        notes: null,
                        priority: null,
                        author: pr.user?.login || null,
                        authorAvatar: pr.user?.avatar_url || null,
                        additions: pr.additions,
                        deletions: pr.deletions,
                        changedFiles: pr.changed_files || null,
                        labels: pr.labels ? JSON.stringify(pr.labels.map(l => l.name)) : null,
                        isCreatedByUser: false, // PR from GitHub profile sync, not manually tracked
                        isValidForLeaderboard: validationResult.isValid,
                        invalidReason: validationResult.reason || null,
                        latestActivityType: null,
                        latestActivityMessage: null,
                        latestActivityAuthor: null,
                        latestActivityAt: null,
                        createdAt: now,
                        updatedAt: now,
                        lastSyncedAt: now,
                        lastViewedAt: now, // Mark as viewed initially

                    });
                }
            } catch (prError) {
                logSyncError('PR processing', prError);
                // Continue with next PR instead of failing entire sync
                continue;
            }
        }

        // Save Issues to trackedIssue table
        await Promise.all(
            issues.map(async (issue) => {
                try {
                    if (!issue || !issue.html_url) {
                        console.warn('Skipping issue with missing html_url:', issue);
                        return;
                    }

                    const issueUrl = issue.html_url;
                    const repoUrl = issueUrl.replace('https://github.com/', '').split('/issues/')[0];
                    if (!repoUrl || !repoUrl.includes('/')) {
                        console.warn('Skipping issue with invalid URL:', issueUrl);
                        return;
                    }

                    const [repoOwner, repoName] = repoUrl.split('/');
                    if (!repoOwner || !repoName) {
                        console.warn('Skipping issue with invalid repo info:', repoUrl);
                        return;
                    }

                    // Check if issue already exists
                    const [existingIssue] = await db
                        .select()
                        .from(trackedIssue)
                        .where(
                            and(
                                eq(trackedIssue.userId, session.user.id),
                                eq(trackedIssue.issueNumber, issue.number),
                                eq(trackedIssue.repoOwner, repoOwner),
                                eq(trackedIssue.repoName, repoName)
                            )
                        )
                        .limit(1);

                    if (existingIssue) {
                        // Update existing issue
                        await db
                            .update(trackedIssue)
                            .set({
                                title: issue.title,
                                state: issue.state,
                                labels: issue.labels ? JSON.stringify(issue.labels.map(l => l.name)) : null,
                                commentsCount: issue.comments || null,
                                author: issue.user?.login || null,
                                authorAvatar: issue.user?.avatar_url || null,
                                lastSyncedAt: now,
                                updatedAt: now,
                            })
                            .where(eq(trackedIssue.id, existingIssue.id));
                    } else {
                        // Insert new issue
                        await db.insert(trackedIssue).values({
                            id: randomUUID(),
                            userId: session.user.id,
                            organizationId: null,
                            issueNumber: issue.number,
                            repoOwner,
                            repoName,
                            title: issue.title,
                            state: issue.state,
                            url: issue.html_url,
                            customName: null,
                            notes: null,
                            priority: null,
                            author: issue.user?.login || null,
                            authorAvatar: issue.user?.avatar_url || null,
                            labels: issue.labels ? JSON.stringify(issue.labels.map(l => l.name)) : null,
                            commentsCount: issue.comments || null,
                            aiAnalysisSummary: null,
                            aiComplexityScore: null,
                            aiSuggestedLabels: null,
                            aiAnalyzedAt: null,
                            latestActivityType: null,
                            latestActivityMessage: null,
                            latestActivityAuthor: null,
                            latestActivityAt: null,
                            createdAt: now,
                            updatedAt: now,
                            lastSyncedAt: now,
                            lastViewedAt: now, // Mark as viewed initially

                        });
                    }
                } catch (issueError) {
                    logSyncError('issue processing', issueError);
                    // Continue with next issue instead of failing entire sync
                }
            }),
        );

        // Calculate statistics (only validated PRs count for leaderboard)
        const stats = await calculateStats(prs, issues, session.user.id);

        // Ensure stats object is valid
        if (!stats || typeof stats !== 'object') {
            throw new Error('Failed to calculate stats');
        }

        // Check if user stats exist
        const [existingStats] = await db
            .select()
            .from(userStats)
            .where(eq(userStats.userId, session.user.id))
            .limit(1);

        if (existingStats) {
            // Update existing stats
            await db
                .update(userStats)
                .set({
                    totalPRs: stats.totalPRs || 0,
                    mergedPRs: stats.mergedPRs || 0,
                    openPRs: stats.openPRs || 0,
                    closedPRs: stats.closedPRs || 0,
                    totalIssues: stats.totalIssues || 0,
                    closedIssues: stats.closedIssues || 0,
                    openIssues: stats.openIssues || 0,
                    totalAdditions: stats.totalAdditions || 0,
                    totalDeletions: stats.totalDeletions || 0,
                    totalCommits: stats.totalCommits || 0,
                    contributionScore: stats.contributionScore || 0,
                    githubUsername: userData.githubUsername,
                    lastSyncedAt: now,
                    updatedAt: now
                })
                .where(eq(userStats.userId, session.user.id));
        } else {
            // Create new stats
            await db.insert(userStats).values({
                id: `stats_${session.user.id}_${Date.now()}`,
                userId: session.user.id,
                githubUsername: userData.githubUsername,
                totalPRs: stats.totalPRs || 0,
                mergedPRs: stats.mergedPRs || 0,
                openPRs: stats.openPRs || 0,
                closedPRs: stats.closedPRs || 0,
                totalIssues: stats.totalIssues || 0,
                closedIssues: stats.closedIssues || 0,
                openIssues: stats.openIssues || 0,
                totalAdditions: stats.totalAdditions || 0,
                totalDeletions: stats.totalDeletions || 0,
                totalCommits: stats.totalCommits || 0,
                contributionScore: stats.contributionScore || 0,
                lastSyncedAt: now,
                createdAt: now,
                updatedAt: now
            });
        }

        // Update user's last sync time
        await db
            .update(user)
            .set({ lastGithubSync: now })
            .where(eq(user.id, session.user.id));

        await deleteCache(`user:profile:${session.user.id}`);
        if (userData.githubUsername) {
            await deleteCache(`user:profile:github:${userData.githubUsername}`);
        }

        return NextResponse.json({
            success: true,
            stats: {
                ...stats,
                lastSyncedAt: now
            },
            syncedItems: {
                prs: prs.length,
                issues: issues.length
            },
            message: `Successfully synced ${prs.length} PRs and ${issues.length} issues from GitHub`
        });
    } catch (error) {
        const errorId = logSyncError('request', error);
        return NextResponse.json(
            {
                error: 'GitHub sync failed. Please try again later.',
                errorId,
            },
            { status: 500 }
        );
    }
}

// Get sync status
export async function GET(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const [userData] = await db
            .select()
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        if (!userData) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const [stats] = await db
            .select()
            .from(userStats)
            .where(eq(userStats.userId, session.user.id))
            .limit(1);

        return NextResponse.json({
            githubConnected: userData.githubConnected,
            githubUsername: userData.githubUsername,
            lastGithubSync: userData.lastGithubSync,
            stats: stats || null
        });
    } catch (error) {
        console.error('Error fetching sync status:', error);
        return NextResponse.json(
            { error: 'Failed to fetch sync status' },
            { status: 500 }
        );
    }
}
