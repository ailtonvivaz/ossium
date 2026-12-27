import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, userStats, trackedPr } from '@/lib/db/schema';
import { eq, sql, desc, and } from 'drizzle-orm';
import { getGithubTokens } from '@/lib/github/tokens';
import { validatePRForLeaderboard, fetchRepoData } from '@/lib/utils/pr-validation';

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
    };
}

interface GitHubIssue {
    number: number;
    state: string;
    title: string;
    html_url: string;
    created_at: string;
    closed_at: string | null;
}

async function fetchGitHubData(username: string, token: string) {
    const headers = {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'ossium-App'
    };

    // Fetch user's PRs (created by them)
    const prsResponse = await fetch(
        `https://api.github.com/search/issues?q=author:${username}+type:pr&per_page=100&sort=created&order=desc`,
        { headers }
    );

    if (!prsResponse.ok) {
        throw new Error(`GitHub API error: ${prsResponse.statusText}`);
    }

    const prsData = await prsResponse.json();
    const prItems = prsData.items || [];

    // Fetch detailed info for each PR to get additions/deletions
    const detailedPRs: GitHubPR[] = [];
    for (const pr of prItems.slice(0, 50)) { // Limit to recent 50 PRs
        const prUrl = pr.pull_request.url;
        const prResponse = await fetch(prUrl, { headers });
        if (prResponse.ok) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const prDetail: any = await prResponse.json();
            detailedPRs.push({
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
            });
        }
    }

    // Fetch user's issues (created by them)
    const issuesResponse = await fetch(
        `https://api.github.com/search/issues?q=author:${username}+type:issue&per_page=100&sort=created&order=desc`,
        { headers }
    );

    if (!issuesResponse.ok) {
        throw new Error(`GitHub API error: ${issuesResponse.statusText}`);
    }

    const issuesData = await issuesResponse.json();
    const issues: GitHubIssue[] = (issuesData.items || []).map((issue: {
        number: number;
        state: string;
        title: string;
        html_url: string;
        created_at: string;
        closed_at: string | null;
    }) => ({
        number: issue.number,
        state: issue.state,
        title: issue.title,
        html_url: issue.html_url,
        created_at: issue.created_at,
        closed_at: issue.closed_at
    }));

    return { prs: detailedPRs, issues };
}

async function calculateStats(prs: GitHubPR[], issues: GitHubIssue[], userId: string) {
    // Get all PRs from database to check validation status
    const allUserPRs = await db
        .select({
            prNumber: trackedPr.prNumber,
            repoOwner: trackedPr.repoOwner,
            repoName: trackedPr.repoName,
            isValidForLeaderboard: trackedPr.isValidForLeaderboard,
            state: trackedPr.state,
            additions: trackedPr.additions,
            deletions: trackedPr.deletions,
            // 'commits' does not exist on trackedPr type, omit from select:
        })
        .from(trackedPr)
        .where(eq(trackedPr.userId, userId));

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

    const mergedPRs = validatedMergedPRs.length; // Only validated for leaderboard
    const openPRs = prs.filter(pr => pr.state === 'open').length;
    const closedPRs = prs.filter(pr => pr.state === 'closed' && pr.merged_at === null).length;

    const closedIssues = issues.filter(issue => issue.state === 'closed').length;
    const openIssues = issues.filter(issue => issue.state === 'open').length;

    // For leaderboard stats, only count validated PRs
    const totalAdditions = validatedMergedPRs.reduce((sum, pr) => sum + pr.additions, 0);
    const totalDeletions = validatedMergedPRs.reduce((sum, pr) => sum + pr.deletions, 0);
    const totalCommits = validatedMergedPRs.reduce((sum, pr) => sum + pr.commits, 0);

    // Contribution score: only validated merged PRs count for leaderboard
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

async function syncUserGitHubData(userId: string, githubUsername: string, token: string) {
    try {
        // Fetch data from GitHub
        const { prs, issues } = await fetchGitHubData(githubUsername, token);

        // Get user data for validation
        const [userData] = await db
            .select()
            .from(user)
            .where(eq(user.id, userId))
            .limit(1);

        if (!userData) {
            return { success: false, error: 'User not found' };
        }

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
            .where(eq(trackedPr.userId, userId))
            .orderBy(desc(trackedPr.createdAt))
            .limit(50);

        const now = new Date();

        // Validate and update PRs
        for (const pr of prs) {
            const prUrl = pr.html_url;
            const repoUrl = prUrl.replace('https://github.com/', '').split('/pull/')[0];
            const [repoOwner, repoName] = repoUrl.split('/');

            // Check if PR already exists
            const [existingPr] = await db
                .select()
                .from(trackedPr)
                .where(
                    and(
                        eq(trackedPr.userId, userId),
                        eq(trackedPr.prNumber, pr.number),
                        eq(trackedPr.repoOwner, repoOwner),
                        eq(trackedPr.repoName, repoName)
                    )
                )
                .limit(1);

            // Validate PR for leaderboard
            const repoData = await fetchRepoData(repoOwner, repoName, token);
            const validationResult = await validatePRForLeaderboard({
                repoOwner,
                repoName,
                author: pr.user?.login || null,
                additions: pr.additions,
                deletions: pr.deletions,
                changedFiles: pr.changed_files || 0,
                commits: pr.commits || 0,
                state: pr.merged_at ? 'merged' : pr.state,
                mergedAt: pr.merged_at,
                createdAt: pr.created_at,
                title: pr.title,
                userGithubUsername: userData.githubUsername || null,
                repoData: repoData || undefined,
                recentPRs: recentPRs.map(rp => ({
                    repoOwner: rp.repoOwner,
                    repoName: rp.repoName,
                    createdAt: rp.createdAt,
                    additions: rp.additions,
                    deletions: rp.deletions,
                })),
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
                        labels: pr.labels ? JSON.stringify(pr.labels.map((l: { name: string }) => l.name)) : null,
                        author: pr.user?.login || null,
                        authorAvatar: pr.user?.avatar_url || null,
                        isValidForLeaderboard: validationResult.isValid,
                        lastSyncedAt: now,
                        updatedAt: now,
                    })
                    .where(eq(trackedPr.id, existingPr.id));
            } else {
                // Insert new PR
                await db.insert(trackedPr).values({
                    id: `pr_${userId}_${pr.number}_${Date.now()}`,
                    userId: userId,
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
                    labels: pr.labels ? JSON.stringify(pr.labels.map((l: { name: string }) => l.name)) : null,
                    isValidForLeaderboard: validationResult.isValid,
                    latestActivityType: null,
                    latestActivityMessage: null,
                    latestActivityAuthor: null,
                    latestActivityAt: null,
                    createdAt: now,
                    updatedAt: now,
                    lastSyncedAt: now,
                    lastViewedAt: now,
                });
            }
        }

        // Calculate statistics (only validated PRs count for leaderboard)
        const stats = await calculateStats(prs, issues, userId);

        // Check if user stats exist
        const [existingStats] = await db
            .select()
            .from(userStats)
            .where(eq(userStats.userId, userId))
            .limit(1);

        if (existingStats) {
            // Update existing stats
            await db
                .update(userStats)
                .set({
                    ...stats,
                    githubUsername,
                    lastSyncedAt: now,
                    updatedAt: now
                })
                .where(eq(userStats.userId, userId));
        } else {
            // Create new stats
            await db.insert(userStats).values({
                id: `stats_${userId}_${Date.now()}`,
                userId,
                githubUsername,
                ...stats,
                lastSyncedAt: now,
                createdAt: now,
                updatedAt: now
            });
        }

        // Update user's last sync time
        await db
            .update(user)
            .set({ lastGithubSync: now })
            .where(eq(user.id, userId));

        return { success: true, stats };
    } catch (error) {
        console.error(`Error syncing user ${githubUsername}:`, error);
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
}

// Cron endpoint - should be called hourly by external cron service (e.g., Vercel Cron, GitHub Actions)
export async function GET(request: NextRequest) {
    try {
        // Verify cron secret — no weak default
        const authHeader = request.headers.get('authorization');
        const cronSecret = process.env.CRON_SECRET;
        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get all users who need syncing (last synced more than 1 hour ago or never synced)
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

        const usersToSync = await db
            .select({
                id: user.id,
                githubUsername: user.githubUsername
            })
            .from(user)
            .where(
                sql`${user.githubConnected} = true AND ${user.githubUsername} IS NOT NULL AND (${user.lastGithubSync} IS NULL OR ${user.lastGithubSync} < ${oneHourAgo})`
            )
            .limit(50); // Limit to 50 users per run to avoid rate limits

        if (usersToSync.length === 0) {
            return NextResponse.json({
                message: 'No users need syncing',
                synced: 0
            });
        }

        // Get GitHub token
        const token = getGithubTokens();
        if (!token) {
            return NextResponse.json(
                { error: 'No GitHub tokens available' },
                { status: 503 }
            );
        }


        // Sync each user
        const results = [];
        for (const userData of usersToSync) {
            if (!userData.githubUsername) continue;

            const result = await syncUserGitHubData(userData.id, userData.githubUsername, token);
            results.push({
                userId: userData.id,
                githubUsername: userData.githubUsername,
                ...result
            });

            // Add a small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        const successCount = results.filter(r => r.success).length;
        const failureCount = results.filter(r => !r.success).length;

        return NextResponse.json({
            message: 'Sync completed',
            synced: successCount,
            failed: failureCount,
            results
        });
    } catch (error) {
        console.error('Error in cron sync:', error);
        return NextResponse.json(
            { error: 'Sync failed', message: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
