import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { prIssueComment, trackedPr, trackedIssue } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getSession } from '@/lib/session';
import { randomUUID } from 'crypto';

// GET - List all Comments for a specific PR or Issue
export async function GET(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const prId = searchParams.get('prId');
    const issueId = searchParams.get('issueId');

    try {
        let comments;

        if (prId) {
            // Verify user owns the PR
            const pr = await db.select().from(trackedPr).where(
                and(eq(trackedPr.id, prId), eq(trackedPr.userId, session.user.id))
            );
            if (pr.length === 0) {
                return NextResponse.json({ error: 'PR not found' }, { status: 404 });
            }

            comments = await db.select().from(prIssueComment)
                .where(eq(prIssueComment.trackedPrId, prId))
                .orderBy(desc(prIssueComment.createdAt));
        } else if (issueId) {
            // Verify user owns the Issue
            const issue = await db.select().from(trackedIssue).where(
                and(eq(trackedIssue.id, issueId), eq(trackedIssue.userId, session.user.id))
            );
            if (issue.length === 0) {
                return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
            }

            comments = await db.select().from(prIssueComment)
                .where(eq(prIssueComment.trackedIssueId, issueId))
                .orderBy(desc(prIssueComment.createdAt));
        } else {
            // Get all comments for user's PRs and Issues
            comments = await db.select().from(prIssueComment)
                .where(eq(prIssueComment.userId, session.user.id))
                .orderBy(desc(prIssueComment.createdAt));
        }

        return NextResponse.json(comments);
    } catch (error) {
        console.error('Error fetching comments:', error);
        return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 });
    }
}

// POST - Add a new Comment to a PR or Issue
export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { content, prId, issueId } = body;

        if (!content || content.trim() === '') {
            return NextResponse.json({ error: 'Comment content is required' }, { status: 400 });
        }

        if (!prId && !issueId) {
            return NextResponse.json({ error: 'Either prId or issueId is required' }, { status: 400 });
        }

        // Verify ownership
        if (prId) {
            const pr = await db.select().from(trackedPr).where(
                and(eq(trackedPr.id, prId), eq(trackedPr.userId, session.user.id))
            );
            if (pr.length === 0) {
                return NextResponse.json({ error: 'PR not found' }, { status: 404 });
            }
        }

        if (issueId) {
            const issue = await db.select().from(trackedIssue).where(
                and(eq(trackedIssue.id, issueId), eq(trackedIssue.userId, session.user.id))
            );
            if (issue.length === 0) {
                return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
            }
        }

        const newComment = {
            id: randomUUID(),
            userId: session.user.id,
            trackedPrId: prId || null,
            trackedIssueId: issueId || null,
            content: content.trim(),
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        await db.insert(prIssueComment).values(newComment);

        return NextResponse.json(newComment, { status: 201 });
    } catch (error) {
        console.error('Error creating comment:', error);
        return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 });
    }
}

// PUT - Update a Comment
export async function PUT(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { id, content } = body;

        if (!id) {
            return NextResponse.json({ error: 'Comment ID is required' }, { status: 400 });
        }

        if (!content || content.trim() === '') {
            return NextResponse.json({ error: 'Comment content is required' }, { status: 400 });
        }

        // Verify ownership
        const existing = await db.select().from(prIssueComment).where(
            and(eq(prIssueComment.id, id), eq(prIssueComment.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
        }

        await db.update(prIssueComment).set({
            content: content.trim(),
            updatedAt: new Date(),
        }).where(eq(prIssueComment.id, id));

        const updated = await db.select().from(prIssueComment).where(eq(prIssueComment.id, id));

        return NextResponse.json(updated[0]);
    } catch (error) {
        console.error('Error updating comment:', error);
        return NextResponse.json({ error: 'Failed to update comment' }, { status: 500 });
    }
}

// DELETE - Remove a Comment
export async function DELETE(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Comment ID is required' }, { status: 400 });
        }

        // Verify ownership before deleting
        const existing = await db.select().from(prIssueComment).where(
            and(eq(prIssueComment.id, id), eq(prIssueComment.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
        }

        await db.delete(prIssueComment).where(eq(prIssueComment.id, id));

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting comment:', error);
        return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
    }
}
