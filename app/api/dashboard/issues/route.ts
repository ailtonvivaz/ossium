import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { trackedIssue } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getSession } from '@/lib/session';
import { getGithubTokens } from '@/lib/github/tokens';
import { randomUUID } from 'crypto';

// Parse GitHub Issue URL to extract owner, repo, and issue number
function parseIssueUrl(url: string): { owner: string; repo: string; issueNumber: number } | null {
    const match = url.match(/github\.com\/([^\/]+)\/([^\/]+)\/issues\/(\d+)/);
    if (!match) return null;
    return { owner: match[1], repo: match[2], issueNumber: parseInt(match[3]) };
}

// Fetch Issue data from GitHub API
async function fetchIssueFromGithub(owner: string, repo: string, issueNumber: number) {
    const token = getGithubTokens();
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`, {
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

// Fetch latest activity for an Issue (comments, state changes)
async function fetchLatestIssueActivity(owner: string, repo: string, issueNumber: number) {
    const token = getGithubTokens();

    try {
        // Fetch comments and events in parallel
        const [commentsRes, eventsRes] = await Promise.all([
            fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/comments?per_page=10&sort=created&direction=desc`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/vnd.github+json',
                },
            }),
            fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/events?per_page=10`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/vnd.github+json',
                },
            }),
        ]);

        const comments = commentsRes.ok ? await commentsRes.json() : [];
        const events = eventsRes.ok ? await eventsRes.json() : [];

        // Combine and find the most recent activity
        const activities: Array<{
            type: string;
            message: string;
            author: string;
            createdAt: Date;
        }> = [];

        // Process comments
        for (const comment of comments) {
            activities.push({
                type: 'comment',
                message: comment.body?.substring(0, 200) || '',
                author: comment.user?.login || 'Unknown',
                createdAt: new Date(comment.created_at),
            });
        }

        // Process events (closed, reopened, labeled, assigned, etc.)
        for (const event of events) {
            let message = '';
            switch (event.event) {
                case 'closed':
                    message = 'Issue was closed';
                    break;
                case 'reopened':
                    message = 'Issue was reopened';
                    break;
                case 'labeled':
                    message = `Label "${event.label?.name}" was added`;
                    break;
                case 'unlabeled':
                    message = `Label "${event.label?.name}" was removed`;
                    break;
                case 'assigned':
                    message = `Assigned to ${event.assignee?.login}`;
                    break;
                case 'unassigned':
                    message = `Unassigned from ${event.assignee?.login}`;
                    break;
                default:
                    continue; // Skip other events
            }

            activities.push({
                type: event.event,
                message,
                author: event.actor?.login || 'Unknown',
                createdAt: new Date(event.created_at),
            });
        }

        // Sort by date (newest first)
        activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        // Return both the latest activity and all activities
        return {
            latest: activities[0] || null,
            all: activities.slice(0, 10) // Return up to 10 recent activities
        };
    } catch (error) {
        console.error('Error fetching issue activity:', error);
        return { latest: null, all: [] };
    }
}

// GET - List all Issues for the current user
export async function GET(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId');

    try {
        let issues;
        if (organizationId) {
            issues = await db.select().from(trackedIssue).where(
                and(eq(trackedIssue.userId, session.user.id), eq(trackedIssue.organizationId, organizationId))
            );
        } else {
            issues = await db.select().from(trackedIssue).where(eq(trackedIssue.userId, session.user.id));
        }

        // Add hasUpdates flag to each issue - check if latest activity is newer than last viewed
        const issuesWithUpdates = issues.map(issue => {
            let hasUpdates = false;
            if (issue.latestActivityAt && issue.lastViewedAt) {
                const activityTime = new Date(issue.latestActivityAt).getTime();
                const viewedTime = new Date(issue.lastViewedAt).getTime();
                hasUpdates = activityTime > viewedTime;
            } else if (issue.latestActivityAt && !issue.lastViewedAt) {
                hasUpdates = true; // Has activity but never viewed
            }
            return { ...issue, hasUpdates };
        });

        return NextResponse.json(issuesWithUpdates);
    } catch (error) {
        console.error('Error fetching issues:', error);
        return NextResponse.json({ error: 'Failed to fetch issues' }, { status: 500 });
    }
}

// POST - Add a new Issue to track
export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { url, customName, notes, priority, organizationId } = body;

        const parsed = parseIssueUrl(url);
        if (!parsed) {
            return NextResponse.json({ error: 'Invalid GitHub Issue URL' }, { status: 400 });
        }

        // Fetch Issue data and latest activity from GitHub
        const [ghData, activityData] = await Promise.all([
            fetchIssueFromGithub(parsed.owner, parsed.repo, parsed.issueNumber),
            fetchLatestIssueActivity(parsed.owner, parsed.repo, parsed.issueNumber),
        ]);

        const latestActivity = activityData.latest;

        // Check if it's actually a PR (GitHub returns PR data for issues endpoint if it's a PR)
        if (ghData.pull_request) {
            return NextResponse.json({ error: 'This is a Pull Request, not an Issue.' }, { status: 400 });
        }

        const newIssue = {
            id: randomUUID(),
            userId: session.user.id,
            organizationId: organizationId || null,
            issueNumber: parsed.issueNumber,
            repoOwner: parsed.owner,
            repoName: parsed.repo,
            title: ghData.title,
            state: ghData.state,
            url: ghData.html_url,
            customName: customName || null,
            notes: notes || null,
            priority: priority || null,
            author: ghData.user?.login || null,
            authorAvatar: ghData.user?.avatar_url || null,
            labels: JSON.stringify(ghData.labels?.map((l: { name: string }) => l.name) || []),
            commentsCount: ghData.comments || 0,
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

        await db.insert(trackedIssue).values(newIssue);

        return NextResponse.json(newIssue, { status: 201 });
    } catch (error) {
        console.error('Error creating issue:', error);
        return NextResponse.json({ error: 'Failed to create issue' }, { status: 500 });
    }
}

// PUT - Update a tracked Issue
export async function PUT(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { id, customName, notes, priority, organizationId, sync, markViewed } = body;

        if (!id) {
            return NextResponse.json({ error: 'Issue ID is required' }, { status: 400 });
        }

        // Verify ownership
        const existing = await db.select().from(trackedIssue).where(
            and(eq(trackedIssue.id, id), eq(trackedIssue.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
        }

        const issue = existing[0];

        // If only marking as viewed, do that and return
        if (markViewed) {
            await db.update(trackedIssue).set({ lastViewedAt: new Date() }).where(eq(trackedIssue.id, id));
            const updated = await db.select().from(trackedIssue).where(eq(trackedIssue.id, id));
            return NextResponse.json({ ...updated[0], hasUpdates: false });
        }

        let updateData: Partial<typeof trackedIssue.$inferInsert> = {
            customName: customName !== undefined ? customName : issue.customName,
            notes: notes !== undefined ? notes : issue.notes,
            priority: priority !== undefined ? priority : issue.priority,
            organizationId: organizationId !== undefined ? organizationId : issue.organizationId,
            updatedAt: new Date(),
        };

        // If sync is requested, fetch latest from GitHub
        let allActivities: Array<{ type: string; message: string; author: string; createdAt: Date }> = [];
        if (sync) {
            const [ghData, activityData] = await Promise.all([
                fetchIssueFromGithub(issue.repoOwner, issue.repoName, issue.issueNumber),
                fetchLatestIssueActivity(issue.repoOwner, issue.repoName, issue.issueNumber),
            ]);
            const latestActivity = activityData.latest;
            allActivities = activityData.all;
            updateData = {
                ...updateData,
                title: ghData.title,
                state: ghData.state,
                author: ghData.user?.login || null,
                authorAvatar: ghData.user?.avatar_url || null,
                labels: JSON.stringify(ghData.labels?.map((l: { name: string }) => l.name) || []),
                commentsCount: ghData.comments || 0,
                latestActivityType: latestActivity?.type || null,
                latestActivityMessage: latestActivity?.message || null,
                latestActivityAuthor: latestActivity?.author || null,
                latestActivityAt: latestActivity?.createdAt || null,
                lastSyncedAt: new Date(),
            };
        }

        await db.update(trackedIssue).set(updateData).where(eq(trackedIssue.id, id));

        const updated = await db.select().from(trackedIssue).where(eq(trackedIssue.id, id));
        const updatedIssue = updated[0];

        // Add hasUpdates flag - check if ANY activity is newer than last viewed
        let hasUpdates = false;
        let newActivitiesCount = 0;

        if (updatedIssue.lastViewedAt) {
            const viewedTime = new Date(updatedIssue.lastViewedAt).getTime();
            // Count activities newer than lastViewedAt
            newActivitiesCount = allActivities.filter(a => a.createdAt.getTime() > viewedTime).length;
            hasUpdates = newActivitiesCount > 0;
        } else if (allActivities.length > 0) {
            // No lastViewedAt means never viewed - all activities are new
            hasUpdates = true;
            newActivitiesCount = allActivities.length;
        }

        return NextResponse.json({
            ...updatedIssue,
            hasUpdates,
            newActivitiesCount,
            recentActivities: allActivities.map(a => ({
                ...a,
                createdAt: a.createdAt.toISOString(),
                isNew: updatedIssue.lastViewedAt ? a.createdAt.getTime() > new Date(updatedIssue.lastViewedAt).getTime() : true
            }))
        });
    } catch (error) {
        console.error('Error updating issue:', error);
        return NextResponse.json({ error: 'Failed to update issue' }, { status: 500 });
    }
}

// DELETE - Remove a tracked Issue
export async function DELETE(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Issue ID is required' }, { status: 400 });
        }

        // Verify ownership before deleting
        const existing = await db.select().from(trackedIssue).where(
            and(eq(trackedIssue.id, id), eq(trackedIssue.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
        }

        await db.delete(trackedIssue).where(eq(trackedIssue.id, id));

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting issue:', error);
        return NextResponse.json({ error: 'Failed to delete issue' }, { status: 500 });
    }
}
