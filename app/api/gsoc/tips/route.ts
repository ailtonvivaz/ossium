import { NextRequest, NextResponse } from 'next/server';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from '@/lib/db';
import { gsocTip, user } from '@/lib/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { nanoid } from 'nanoid';

function isAdmin(email?: string | null): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  return adminEmails.includes(email.toLowerCase());
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const org = searchParams.get('org');
  const tipId = searchParams.get('id');
  const fetchAll = searchParams.get('all') === '1';
  const requestedLimit = Number(searchParams.get('limit') || 20);
  const limit = Math.min(100, isNaN(requestedLimit) ? 20 : requestedLimit);
  const pendingOnly = searchParams.get('pending') === '1' || searchParams.get('approved') === 'false';

  const needsAdmin = pendingOnly || fetchAll || !!tipId;

  if (needsAdmin) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user?.email || !isAdmin(session.user.email)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
  }

  // Single tip by ID (for management; admin only via needsAdmin check above)
  if (tipId) {
    const [row] = await db
      .select({
        id: gsocTip.id,
        gsocOrgSlug: gsocTip.gsocOrgSlug,
        year: gsocTip.year,
        question: gsocTip.question,
        answer: gsocTip.answer,
        submittedBy: gsocTip.submittedBy,
        approved: gsocTip.approved,
        createdAt: gsocTip.createdAt,
        updatedAt: gsocTip.updatedAt,
        submitterName: user.name,
        submitterEmail: user.email,
        submitterGithub: user.githubUsername,
        submitterIsPremium: user.isPremium,
        submitterImage: user.image,
      })
      .from(gsocTip)
      .leftJoin(user, eq(gsocTip.submittedBy, user.id))
      .where(eq(gsocTip.id, tipId))
      .limit(1);

    return NextResponse.json({ tips: row ? [row] : [] });
  }

  // Admin: fetch ALL tips (approved + pending)
  if (fetchAll) {
    const rows = await db
      .select({
        id: gsocTip.id,
        gsocOrgSlug: gsocTip.gsocOrgSlug,
        year: gsocTip.year,
        question: gsocTip.question,
        answer: gsocTip.answer,
        submittedBy: gsocTip.submittedBy,
        approved: gsocTip.approved,
        createdAt: gsocTip.createdAt,
        updatedAt: gsocTip.updatedAt,
        submitterName: user.name,
        submitterEmail: user.email,
        submitterGithub: user.githubUsername,
        submitterIsPremium: user.isPremium,
        submitterImage: user.image,
      })
      .from(gsocTip)
      .leftJoin(user, eq(gsocTip.submittedBy, user.id))
      .orderBy(desc(gsocTip.createdAt))
      .limit(limit);

    return NextResponse.json({ tips: rows });
  }

  let whereClause;
  if (pendingOnly) {
    whereClause = eq(gsocTip.approved, false);
    if (org) {
      whereClause = and(whereClause, eq(gsocTip.gsocOrgSlug, org)) as any;
    }

    // Enriched select with submitter details for admin review
    const rows = await db
      .select({
        id: gsocTip.id,
        gsocOrgSlug: gsocTip.gsocOrgSlug,
        year: gsocTip.year,
        question: gsocTip.question,
        answer: gsocTip.answer,
        submittedBy: gsocTip.submittedBy,
        approved: gsocTip.approved,
        createdAt: gsocTip.createdAt,
        updatedAt: gsocTip.updatedAt,
        submitterName: user.name,
        submitterEmail: user.email,
        submitterGithub: user.githubUsername,
        submitterIsPremium: user.isPremium,
        submitterImage: user.image,
      })
      .from(gsocTip)
      .leftJoin(user, eq(gsocTip.submittedBy, user.id))
      .where(whereClause)
      .orderBy(desc(gsocTip.createdAt))
      .limit(limit);

    return NextResponse.json({ tips: rows });
  } else {
    whereClause = eq(gsocTip.approved, true);
    if (org) {
      whereClause = and(whereClause, eq(gsocTip.gsocOrgSlug, org)) as any;
    }
  }

  const rows = await db.select().from(gsocTip)
    .where(whereClause)
    .orderBy(desc(gsocTip.createdAt))
    .limit(limit);

  return NextResponse.json({ tips: rows });
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return NextResponse.json({ error: 'Login required' }, { status: 401 });

  // Rate limiting handled by middleware / api/rate-limit for now (low volume expected)

  const body = await request.json();
  const { gsocOrgSlug, year, question, answer } = body;
  if (!question || !answer || question.length < 5 || answer.length < 10) {
    return NextResponse.json({ error: 'Question and answer required (min length)' }, { status: 400 });
  }

  const id = nanoid(10);
  const [row] = await db.insert(gsocTip).values({
    id,
    gsocOrgSlug: gsocOrgSlug || null,
    year: year || null,
    question: question.slice(0, 300),
    answer: answer.slice(0, 2000),
    submittedBy: session.user.id,
    approved: false,
    createdAt: new Date() as any,
    updatedAt: new Date() as any,
  }).returning();

  return NextResponse.json({ tip: row, message: 'Submitted for review. Thanks!' });
}

// PATCH for admins: approve/unapprove + full edit of text/org/year etc.
export async function PATCH(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const body = await request.json();
  const { id, approved, question, answer, gsocOrgSlug, year } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const updateData: any = { updatedAt: new Date() as any };
  if (approved !== undefined) updateData.approved = !!approved;
  if (typeof question === 'string') updateData.question = question.slice(0, 300);
  if (typeof answer === 'string') updateData.answer = answer.slice(0, 2000);
  if (gsocOrgSlug !== undefined) updateData.gsocOrgSlug = gsocOrgSlug || null;
  if (year !== undefined) updateData.year = year ? Number(year) : null;

  await db.update(gsocTip).set(updateData).where(eq(gsocTip.id, id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id required' }, { status: 400 });
  }

  await db.delete(gsocTip).where(eq(gsocTip.id, id));
  return NextResponse.json({ ok: true, deletedId: id });
}
