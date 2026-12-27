import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { claimedProject, marketplaceJob, user } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { logAuditEvent } from "@/lib/audit";
import { isMarketplaceEnabled } from "@/lib/feature-flags";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function marketplaceLockedResponse() {
  return NextResponse.json(
    { error: "Marketplace is temporarily unavailable." },
    { status: 503 }
  );
}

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

/** List all marketplace jobs (any status) with poster + repo */
export async function GET(req: NextRequest) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const status = req.nextUrl.searchParams.get("status"); // active | closed | all
    const limit = Math.min(
      Number(req.nextUrl.searchParams.get("limit") || 100) || 100,
      300
    );

    const rows = await db
      .select({
        job: marketplaceJob,
        repoFullName: claimedProject.repoFullName,
        posterName: user.name,
        posterEmail: user.email,
        posterGithub: user.githubUsername,
        posterImage: user.image,
      })
      .from(marketplaceJob)
      .innerJoin(
        claimedProject,
        eq(marketplaceJob.claimedProjectId, claimedProject.id)
      )
      .innerJoin(user, eq(marketplaceJob.postedByUserId, user.id))
      .orderBy(desc(marketplaceJob.createdAt))
      .limit(limit);

    const filtered =
      status && status !== "all"
        ? rows.filter((r) => r.job.status === status)
        : rows;

    return NextResponse.json({
      jobs: filtered.map((r) => ({
        id: r.job.id,
        title: r.job.title,
        description: r.job.description,
        companyName: r.job.companyName,
        employmentType: r.job.employmentType,
        location: r.job.location,
        isRemote: r.job.isRemote,
        status: r.job.status,
        claimedProjectId: r.job.claimedProjectId,
        postedByUserId: r.job.postedByUserId,
        contactEmail: r.job.contactEmail,
        contactUrl: r.job.contactUrl,
        applyUrl: r.job.applyUrl,
        createdAt: r.job.createdAt,
        updatedAt: r.job.updatedAt,
        repoFullName: r.repoFullName,
        poster: {
          name: r.posterName,
          email: r.posterEmail,
          githubUsername: r.posterGithub,
          image: r.posterImage,
        },
      })),
    });
  } catch (err) {
    console.error("[admin/marketplace-jobs GET]", err);
    return NextResponse.json(
      { error: "Failed to load jobs" },
      { status: 500 }
    );
  }
}

/** Admin update job status (active | closed) */
export async function PATCH(req: NextRequest) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const status =
      body?.status === "active" || body?.status === "closed"
        ? body.status
        : null;

    if (!id || !status) {
      return NextResponse.json(
        { error: "id and status (active|closed) are required" },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({
        id: marketplaceJob.id,
        title: marketplaceJob.title,
        status: marketplaceJob.status,
        postedByUserId: marketplaceJob.postedByUserId,
      })
      .from(marketplaceJob)
      .where(eq(marketplaceJob.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const [job] = await db
      .update(marketplaceJob)
      .set({ status, updatedAt: new Date() })
      .where(eq(marketplaceJob.id, id))
      .returning();

    await logAuditEvent({
      adminId: session.user.id,
      targetUserId: existing.postedByUserId,
      action: "admin_job_status",
      details: JSON.stringify({
        jobId: id,
        title: existing.title,
        from: existing.status,
        to: status,
      }),
      request: req,
    });

    return NextResponse.json({ ok: true, job });
  } catch (err) {
    console.error("[admin/marketplace-jobs PATCH]", err);
    return NextResponse.json(
      { error: "Failed to update job" },
      { status: 500 }
    );
  }
}

/** Admin permanently delete a job */
export async function DELETE(req: NextRequest) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id =
      req.nextUrl.searchParams.get("id")?.trim() ||
      (await req.json().catch(() => ({}))).id;

    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const [existing] = await db
      .select({
        id: marketplaceJob.id,
        title: marketplaceJob.title,
        postedByUserId: marketplaceJob.postedByUserId,
      })
      .from(marketplaceJob)
      .where(eq(marketplaceJob.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    await db.delete(marketplaceJob).where(eq(marketplaceJob.id, id));

    await logAuditEvent({
      adminId: session.user.id,
      targetUserId: existing.postedByUserId,
      action: "admin_job_delete",
      details: JSON.stringify({
        jobId: id,
        title: existing.title,
      }),
      request: req,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/marketplace-jobs DELETE]", err);
    return NextResponse.json(
      { error: "Failed to delete job" },
      { status: 500 }
    );
  }
}
