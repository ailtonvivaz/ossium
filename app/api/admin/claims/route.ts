import { NextRequest, NextResponse } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { claimedProject, marketplaceJob, user } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { logAuditEvent } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const adminEmails =
    process.env.ADMIN_EMAILS?.split(",").map((e) => e.trim().toLowerCase()) ||
    [];
  return adminEmails.includes(email.toLowerCase());
}

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user?.email || !isAdminEmail(session.user.email)) {
    return null;
  }
  return session;
}

/** List all claimed projects with owner + job count */
export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limit = Math.min(
      Number(req.nextUrl.searchParams.get("limit") || 100) || 100,
      300
    );

    const rows = await db
      .select({
        claim: claimedProject,
        ownerName: user.name,
        ownerEmail: user.email,
        ownerGithub: user.githubUsername,
        ownerImage: user.image,
      })
      .from(claimedProject)
      .innerJoin(user, eq(claimedProject.userId, user.id))
      .orderBy(desc(claimedProject.claimedAt))
      .limit(limit);

    // Job counts per claim (cascade will remove jobs on delete)
    const jobCounts = await db
      .select({
        claimedProjectId: marketplaceJob.claimedProjectId,
        n: count(),
      })
      .from(marketplaceJob)
      .groupBy(marketplaceJob.claimedProjectId);

    const countMap = new Map(
      jobCounts.map((r) => [r.claimedProjectId, Number(r.n)])
    );

    return NextResponse.json({
      claims: rows.map((r) => ({
        id: r.claim.id,
        userId: r.claim.userId,
        repoFullName: r.claim.repoFullName,
        githubUsername: r.claim.githubUsername,
        verificationMethod: r.claim.verificationMethod,
        status: r.claim.status,
        claimedAt: r.claim.claimedAt,
        updatedAt: r.claim.updatedAt,
        jobCount: countMap.get(r.claim.id) ?? 0,
        owner: {
          name: r.ownerName,
          email: r.ownerEmail,
          githubUsername: r.ownerGithub,
          image: r.ownerImage,
        },
      })),
    });
  } catch (err) {
    console.error("[admin/claims GET]", err);
    return NextResponse.json(
      { error: "Failed to load claims" },
      { status: 500 }
    );
  }
}

/**
 * Admin permanently delete a claim.
 * Related marketplace jobs cascade via FK (claimed_project_id ON DELETE CASCADE).
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let id = req.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = typeof body?.id === "string" ? body.id.trim() : "";
    }

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const [existing] = await db
      .select({
        id: claimedProject.id,
        userId: claimedProject.userId,
        repoFullName: claimedProject.repoFullName,
        githubUsername: claimedProject.githubUsername,
      })
      .from(claimedProject)
      .where(eq(claimedProject.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Claim not found" }, { status: 404 });
    }

    // Count jobs that will cascade
    const [jobRow] = await db
      .select({ n: count() })
      .from(marketplaceJob)
      .where(eq(marketplaceJob.claimedProjectId, id));

    const jobsRemoved = Number(jobRow?.n ?? 0);

    await db.delete(claimedProject).where(eq(claimedProject.id, id));

    await logAuditEvent({
      adminId: session.user.id,
      targetUserId: existing.userId,
      action: "admin_claim_delete",
      details: JSON.stringify({
        claimId: id,
        repoFullName: existing.repoFullName,
        githubUsername: existing.githubUsername,
        jobsRemoved,
      }),
      request: req,
    });

    return NextResponse.json({ ok: true, jobsRemoved });
  } catch (err) {
    console.error("[admin/claims DELETE]", err);
    return NextResponse.json(
      { error: "Failed to delete claim" },
      { status: 500 }
    );
  }
}
