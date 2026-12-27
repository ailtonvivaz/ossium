import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { organization, trackedPr, trackedIssue } from '@/lib/db/schema';
import { eq, and, count } from 'drizzle-orm';
import { getSession } from '@/lib/session';
import { randomUUID } from 'crypto';

// GET - List all Organizations for the current user
export async function GET() {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const orgs = await db.select().from(organization).where(eq(organization.userId, session.user.id));

        // Get counts for each organization
        const orgsWithCounts = await Promise.all(
            orgs.map(async (org) => {
                const [[prCount], [issueCount]] = await Promise.all([
                    db
                        .select({ count: count() })
                        .from(trackedPr)
                        .where(eq(trackedPr.organizationId, org.id)),
                    db
                        .select({ count: count() })
                        .from(trackedIssue)
                        .where(eq(trackedIssue.organizationId, org.id)),
                ]);

                return {
                    ...org,
                    prCount: prCount?.count || 0,
                    issueCount: issueCount?.count || 0,
                };
            })
        );

        return NextResponse.json(orgsWithCounts);
    } catch (error) {
        console.error('Error fetching organizations:', error);
        return NextResponse.json({ error: 'Failed to fetch organizations' }, { status: 500 });
    }
}

// POST - Create a new Organization
export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { name, displayName, avatarUrl } = body;

        if (!name || name.trim() === '') {
            return NextResponse.json({ error: 'Organization name is required' }, { status: 400 });
        }

        const newOrg = {
            id: randomUUID(),
            userId: session.user.id,
            name: name.trim().toLowerCase().replace(/\s+/g, '-'),
            displayName: displayName || name,
            avatarUrl: avatarUrl || null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        await db.insert(organization).values(newOrg);

        return NextResponse.json(newOrg, { status: 201 });
    } catch (error) {
        console.error('Error creating organization:', error);
        return NextResponse.json({ error: 'Failed to create organization' }, { status: 500 });
    }
}

// PUT - Update an Organization
export async function PUT(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await req.json();
        const { id, name, displayName, avatarUrl } = body;

        if (!id) {
            return NextResponse.json({ error: 'Organization ID is required' }, { status: 400 });
        }

        // Verify ownership
        const existing = await db.select().from(organization).where(
            and(eq(organization.id, id), eq(organization.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
        }

        const updateData = {
            name: name ? name.trim().toLowerCase().replace(/\s+/g, '-') : existing[0].name,
            displayName: displayName !== undefined ? displayName : existing[0].displayName,
            avatarUrl: avatarUrl !== undefined ? avatarUrl : existing[0].avatarUrl,
            updatedAt: new Date(),
        };

        await db.update(organization).set(updateData).where(eq(organization.id, id));

        const updated = await db.select().from(organization).where(eq(organization.id, id));

        return NextResponse.json(updated[0]);
    } catch (error) {
        console.error('Error updating organization:', error);
        return NextResponse.json({ error: 'Failed to update organization' }, { status: 500 });
    }
}

// DELETE - Remove an Organization (PRs/Issues will have organizationId set to null)
export async function DELETE(req: NextRequest) {
    const session = await getSession();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Organization ID is required' }, { status: 400 });
        }

        // Verify ownership before deleting
        const existing = await db.select().from(organization).where(
            and(eq(organization.id, id), eq(organization.userId, session.user.id))
        );

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
        }

        await db.delete(organization).where(eq(organization.id, id));

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting organization:', error);
        return NextResponse.json({ error: 'Failed to delete organization' }, { status: 500 });
    }
}
