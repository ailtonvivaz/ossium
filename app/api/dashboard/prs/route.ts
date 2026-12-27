import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { trackedPr, user } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getSession } from '@/lib/session';
import { getGithubTokens } from '@/lib/github/tokens';
import { randomUUID } from 'crypto';
import { validatePRForLeaderboard, fetchRepoData } from '@/lib/utils/pr-validation';

// Parse GitHub PR URL to extract owner, repo, and PR number
function parsePrUrl(url: string): { owner: string; repo: string; prNumber: number } | null {
    const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)\/pull\/(\d+)/);
    if (!match) return null;
    return { owner: match[1], repo: match[2], prNumber: parseInt(match[3]) };
}

// Fetch PR data from GitHub API
async function fetchPrFromGithub(owner: string, repo: string, prNumber: number) {
    const token = getGithubTokens();
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`, {
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
        },
        next: { revalidate: 60 },
    });

    if (!res.ok) {
        throw new Error(`GitHub API error: ${res.status}`);
    }

    return res.json();
}

// Fetch latest activity for a PR (comments, reviews)
async function fetchLatestPrActivity(owner: string, repo: string, prNumber: number) {
    const token = getGithubTokens();

    try {
        // Fetch comments, reviews, and review comments in parallel
        const [commentsRes, reviewsRes, reviewCommentsRes] = await Promise.all([
            // Issue comments (general PR comments)
            fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${prNumber}/comments?per_page=30&sort=created&direction=desc`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/vnd.github+json',
                },
            }),
            // PR reviews (approvals, change requests)
            fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/reviews?per_page=30`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/vnd.github+json',
                },
            }),
            // Review comments (inline code comments)
            fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/comments?per_page=30&sort=created&direction=desc`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/vnd.github+json',
                },
            }),
        ]);

        const comments = commentsRes.ok ? await commentsRes.json() : [];
        const reviews = reviewsRes.ok ? await reviewsRes.json() : [];
        const reviewComments = reviewCommentsRes.ok ? await reviewCommentsRes.json() : [];

        // Combine and find the most recent activity
        const activities: Array<{
            type: string;
            message: string;
            author: string;
            createdAt: Date;
        }> = [];

        // Process issue comments (general PR comments)
        for (const comment of comments) {
            activities.push({
                type: 'comment',
                message: comment.body?.substring(0, 200) || '',
                author: comment.user?.login || 'Unknown',
                createdAt: new Date(comment.created_at),
            });
        }

        // Process reviews (approvals, change requests)
        for (const review of reviews) {
            if (review.state && review.state !== 'PENDING') {
                const reviewType = review.state === 'APPROVED' ? 'approved'
                    : review.state === 'CHANGES_REQUESTED' ? 'changes_requested'
                        : review.state === 'COMMENTED' ? 'review_comment'
                            : 'review';
                activities.push({
                    type: reviewType,
                    message: review.body?.substring(0, 200) || `Review: ${review.state}`,
                    author: review.user?.login || 'Unknown',
                    createdAt: new Date(review.submitted_at),
                });
            }
        }

        // Process review comments (inline code comments)
        for (const comment of reviewComments) {
            activities.push({
                type: 'code_comment',
                message: comment.body?.substring(0, 200) || '',
                author: comment.user?.login || 'Unknown',
                createdAt: new Date(comment.created_at),
            });
        }

        // Sort by date (newest first)
        activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        // Return both the latest activity and all activities (up to 20)
        return {
            latest: activities[0] || null,
            all: activities.slice(0, 20) // Return up to 20 recent activities
        };
    } catch (error) {
        console.error('Error fetching PR activity:', error);
        return { latest: null, all: [] };
    }
}

// GET - List all PRs for the current user
export async function GET(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId');

    try {
        let prs;
        if (organizationId) {
            prs = await db.select().from(trackedPr).where(
                and(eq(trackedPr.userId, session.user.id), eq(trackedPr.organizationId, organizationId))
            );
        } else {
            prs = await db.select().from(trackedPr).where(eq(trackedPr.userId, session.user.id));
        }

        // Add hasUpdates flag to each PR - check if latest activity is newer than last viewed
        const prsWithUpdates = prs.map(pr => {
            let hasUpdates = false;
            if (pr.latestActivityAt && pr.lastViewedAt) {
                const activityTime = new Date(pr.latestActivityAt).getTime();
                const viewedTime = new Date(pr.lastViewedAt).getTime();
                hasUpdates = activityTime > viewedTime;
            } else if (pr.latestActivityAt && !pr.lastViewedAt) {
                hasUpdates = true; // Has activity but never viewed
            }
            return { ...pr, hasUpdates };
        });

        return NextResponse.json(prsWithUpdates);
    } catch (error) {
        console.error('Error fetching PRs:', error);
        return NextResponse.json({ error: 'Failed to fetch PRs' }, { status: 500 });
    }
}

// POST - Add a new PR to track
export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { url, customName, notes, priority, organizationId } = body;

        const parsed = parsePrUrl(url);
        if (!parsed) {
            return NextResponse.json({ error: 'Invalid GitHub PR URL' }, { status: 400 });
        }

        // Fetch PR data and latest activity from GitHub
        const [ghData, activityData] = await Promise.all([
            fetchPrFromGithub(parsed.owner, parsed.repo, parsed.prNumber),
            fetchLatestPrActivity(parsed.owner, parsed.repo, parsed.prNumber),
        ]);

        const latestActivity = activityData.latest;

        // Get user data for validation
        const [userData] = await db
            .select()
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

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

        // Validate PR for leaderboard
        const token = getGithubTokens();
        const repoData = token ? await fetchRepoData(parsed.owner, parsed.repo, token) : null;
        const validationResult = await validatePRForLeaderboard({
            repoOwner: parsed.owner,
            repoName: parsed.repo,
            author: ghData.user?.login || null,
            additions: ghData.additions || 0,
            deletions: ghData.deletions || 0,
            changedFiles: ghData.changed_files || 0,
            commits: ghData.commits || 0,
            state: ghData.merged ? 'merged' : ghData.state,
            mergedAt: ghData.merged_at || null,
            createdAt: ghData.created_at || new Date().toISOString(),
            title: ghData.title,
            userGithubUsername: userData?.githubUsername || null,
            repoData: repoData || undefined,
            recentPRs: recentPRs.map(rp => ({
                repoOwner: rp.repoOwner,
                repoName: rp.repoName,
                createdAt: rp.createdAt,
                additions: rp.additions,
                deletions: rp.deletions,
            })),
        });

        const newPr = {
            id: randomUUID(),
            userId: session.user.id,
            organizationId: organizationId || null,
            prNumber: parsed.prNumber,
            repoOwner: parsed.owner,
            repoName: parsed.repo,
            title: ghData.title,
            state: ghData.merged ? 'merged' : ghData.state,
            url: ghData.html_url,
            customName: customName || null,
            notes: notes || null,
            priority: priority || null,
            author: ghData.user?.login || null,
            authorAvatar: ghData.user?.avatar_url || null,
            additions: ghData.additions || 0,
            deletions: ghData.deletions || 0,
            changedFiles: ghData.changed_files || 0,
            labels: JSON.stringify(ghData.labels?.map((l: { name: string }) => l.name) || []),
            isValidForLeaderboard: validationResult.isValid,
            invalidReason: validationResult.reason || null,
            latestActivityType: latestActivity?.type || null,
            latestActivityMessage: latestActivity?.message || null,
            latestActivityAuthor: latestActivity?.author || null,
            latestActivityAt: latestActivity?.createdAt || null,
            createdAt: new Date(),
            updatedAt: new Date(),
            lastSyncedAt: new Date(),
            // Set lastViewedAt to match latestActivityAt so only NEW activity after adding triggers notification
            lastViewedAt: latestActivity?.createdAt || new Date(),
            isCreatedByUser: true,
        };

        await db.insert(trackedPr).values(newPr);

        return NextResponse.json(newPr, { status: 201 });
    } catch (error) {
        console.error('Error creating PR:', error);
        return NextResponse.json({ error: 'Failed to create PR' }, { status: 500 });
    }
}

// PUT - Update a tracked PR
export async function PUT(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { id, customName, notes, priority, organizationId, sync, markViewed } = body;

        if (!id) {
            return NextResponse.json({ error: 'PR ID is required' }, { status: 400 });
        }

        // Verify ownership
        const existing = await db.select().from(trackedPr).where(
            and(eq(trackedPr.id, id), eq(trackedPr.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'PR not found' }, { status: 404 });
        }

        const pr = existing[0];

        // If only marking as viewed, do that and return
        if (markViewed) {
            await db.update(trackedPr).set({ lastViewedAt: new Date() }).where(eq(trackedPr.id, id));
            const updated = await db.select().from(trackedPr).where(eq(trackedPr.id, id));
            return NextResponse.json({ ...updated[0], hasUpdates: false });
        }

        let updateData: Partial<typeof trackedPr.$inferInsert> = {
            customName: customName !== undefined ? customName : pr.customName,
            notes: notes !== undefined ? notes : pr.notes,
            priority: priority !== undefined ? priority : pr.priority,
            organizationId: organizationId !== undefined ? organizationId : pr.organizationId,
            updatedAt: new Date(),
        };

        // If sync is requested, fetch latest from GitHub
        let allActivities: Array<{ type: string; message: string; author: string; createdAt: Date }> = [];
        if (sync) {
            const [ghData, activityData] = await Promise.all([
                fetchPrFromGithub(pr.repoOwner, pr.repoName, pr.prNumber),
                fetchLatestPrActivity(pr.repoOwner, pr.repoName, pr.prNumber),
            ]);
            const latestActivity = activityData.latest;
            allActivities = activityData.all;
            console.log('[PR Sync] Latest activity:', latestActivity);
            console.log('[PR Sync] All activities count:', allActivities.length);
            console.log('[PR Sync] Current lastViewedAt:', pr.lastViewedAt);
            updateData = {
                ...updateData,
                title: ghData.title,
                state: ghData.merged ? 'merged' : ghData.state,
                author: ghData.user?.login || null,
                authorAvatar: ghData.user?.avatar_url || null,
                additions: ghData.additions || 0,
                deletions: ghData.deletions || 0,
                changedFiles: ghData.changed_files || 0,
                labels: JSON.stringify(ghData.labels?.map((l: { name: string }) => l.name) || []),
                latestActivityType: latestActivity?.type || null,
                latestActivityMessage: latestActivity?.message || null,
                latestActivityAuthor: latestActivity?.author || null,
                latestActivityAt: latestActivity?.createdAt || null,
                lastSyncedAt: new Date(),
            };
        }

        await db.update(trackedPr).set(updateData).where(eq(trackedPr.id, id));

        const updated = await db.select().from(trackedPr).where(eq(trackedPr.id, id));
        const updatedPr = updated[0];

        console.log('[PR Sync] Updated PR from DB:', {
            latestActivityAt: updatedPr.latestActivityAt,
            lastViewedAt: updatedPr.lastViewedAt,
            latestActivityType: updatedPr.latestActivityType,
        });

        // Add hasUpdates flag - check if ANY activity is newer than last viewed
        let hasUpdates = false;
        let newActivitiesCount = 0;

        if (updatedPr.lastViewedAt) {
            const viewedTime = new Date(updatedPr.lastViewedAt).getTime();
            // Count activities newer than lastViewedAt
            newActivitiesCount = allActivities.filter(a => a.createdAt.getTime() > viewedTime).length;
            hasUpdates = newActivitiesCount > 0;
            console.log('[PR Sync] Comparing with lastViewedAt:', { viewedTime, newActivitiesCount, hasUpdates });
        } else if (allActivities.length > 0) {
            // No lastViewedAt means never viewed - all activities are new
            hasUpdates = true;
            newActivitiesCount = allActivities.length;
            console.log('[PR Sync] No lastViewedAt - all activities are new:', { newActivitiesCount });
        }

        return NextResponse.json({
            ...updatedPr,
            hasUpdates,
            newActivitiesCount,
            recentActivities: allActivities.map(a => ({
                ...a,
                createdAt: a.createdAt.toISOString(),
                isNew: updatedPr.lastViewedAt ? a.createdAt.getTime() > new Date(updatedPr.lastViewedAt).getTime() : true
            }))
        });
    } catch (error) {
        console.error('Error updating PR:', error);
        return NextResponse.json({ error: 'Failed to update PR' }, { status: 500 });
    }
}

// DELETE - Remove a tracked PR
export async function DELETE(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'PR ID is required' }, { status: 400 });
        }

        // Verify ownership before deleting
        const existing = await db.select().from(trackedPr).where(
            and(eq(trackedPr.id, id), eq(trackedPr.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'PR not found' }, { status: 404 });
        }

        await db.delete(trackedPr).where(eq(trackedPr.id, id));

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting PR:', error);
        return NextResponse.json({ error: 'Failed to delete PR' }, { status: 500 });
    }
}
