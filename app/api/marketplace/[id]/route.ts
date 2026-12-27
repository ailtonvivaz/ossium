import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { claimedProject, marketplaceJob, user } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { listVerifiedClaimsForUser } from "@/lib/claims";
import { isMarketplaceEnabled } from "@/lib/feature-flags";
import { getRepoMetricsMap } from "@/lib/repo-metrics";
import { sanitizeInput } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function marketplaceLockedResponse() {
  return NextResponse.json(
    { error: "Marketplace is temporarily unavailable." },
    { status: 503 }
  );
}

const EMPLOYMENT = new Set([
  "full-time",
  "part-time",
  "contract",
  "internship",
  "freelance",
  "volunteer",
]);

function parseSkills(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function skillsToJson(body: Record<string, unknown>): string {
  if (Array.isArray(body.skills)) {
    return JSON.stringify(
      body.skills
        .map((s) => sanitizeInput(String(s)).slice(0, 40))
        .filter(Boolean)
        .slice(0, 20)
    );
  }
  if (typeof body.skills === "string") {
    return JSON.stringify(
      body.skills
        .split(",")
        .map((s) => sanitizeInput(s).slice(0, 40))
        .filter(Boolean)
        .slice(0, 20)
    );
  }
  return "[]";
}

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const { id } = await ctx.params;
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const [row] = await db
      .select({
        job: marketplaceJob,
        repoFullName: claimedProject.repoFullName,
        posterName: user.name,
        posterGithub: user.githubUsername,
        posterImage: user.image,
      })
      .from(marketplaceJob)
      .innerJoin(
        claimedProject,
        eq(marketplaceJob.claimedProjectId, claimedProject.id)
      )
      .innerJoin(user, eq(marketplaceJob.postedByUserId, user.id))
      .where(eq(marketplaceJob.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const session = await auth.api.getSession({ headers: _req.headers });
    const isOwner = session?.user?.id === row.job.postedByUserId;

    if (row.job.status !== "active" && !isOwner) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const metricsMap = await getRepoMetricsMap([row.repoFullName]);
    const repoMetrics =
      metricsMap.get(row.repoFullName.toLowerCase()) ?? null;

    return NextResponse.json({
      job: {
        ...row.job,
        skills: parseSkills(row.job.skills),
        repoFullName: row.repoFullName,
        poster: {
          name: row.posterName,
          githubUsername: row.posterGithub,
          image: row.posterImage,
        },
        isOwner: Boolean(isOwner),
        repoMetrics,
      },
    });
  } catch (e) {
    console.error("[marketplace id GET]", e);
    return NextResponse.json({ error: "Failed to load job" }, { status: 500 });
  }
}

/**
 * Update a job (poster only).
 * Body may include status (active|closed) and/or full listing fields.
 */
export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    const [existing] = await db
      .select()
      .from(marketplaceJob)
      .where(
        and(
          eq(marketplaceJob.id, id),
          eq(marketplaceJob.postedByUserId, session.user.id)
        )
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const updates: Partial<typeof marketplaceJob.$inferInsert> = {
      updatedAt: new Date(),
    };

    // Status-only toggle
    if (body.status === "closed" || body.status === "active") {
      updates.status = body.status;
    }

    // Full field edit (any of these present)
    const editingContent =
      body.title != null ||
      body.description != null ||
      body.companyName != null ||
      body.employmentType != null ||
      body.claimedProjectId != null ||
      body.location != null ||
      body.isRemote != null ||
      body.salaryMin != null ||
      body.salaryMax != null ||
      body.salaryCurrency != null ||
      body.skills != null ||
      body.contactEmail != null ||
      body.contactUrl != null ||
      body.applyUrl != null;

    if (editingContent) {
      const title =
        body.title != null
          ? sanitizeInput(String(body.title)).slice(0, 200)
          : existing.title;
      const description =
        body.description != null
          ? String(body.description).trim().slice(0, 20000)
          : existing.description;
      const companyName =
        body.companyName != null
          ? sanitizeInput(String(body.companyName)).slice(0, 120)
          : existing.companyName;
      const employmentType =
        body.employmentType != null
          ? sanitizeInput(String(body.employmentType)).toLowerCase()
          : existing.employmentType;

      if (!title || !description || !companyName) {
        return NextResponse.json(
          { error: "Title, description, and company name are required" },
          { status: 400 }
        );
      }
      if (!EMPLOYMENT.has(employmentType)) {
        return NextResponse.json(
          { error: "Invalid employment type" },
          { status: 400 }
        );
      }

      if (body.claimedProjectId != null) {
        const claimedProjectId = sanitizeInput(
          String(body.claimedProjectId || "")
        );
        const claims = await listVerifiedClaimsForUser(session.user.id);
        if (!claims.some((c) => c.id === claimedProjectId)) {
          return NextResponse.json(
            { error: "Invalid claimed project" },
            { status: 403 }
          );
        }
        updates.claimedProjectId = claimedProjectId;
      }

      const contactEmail =
        body.contactEmail != null
          ? sanitizeInput(String(body.contactEmail)).slice(0, 200)
          : existing.contactEmail || "";
      const contactUrl =
        body.contactUrl != null
          ? sanitizeInput(String(body.contactUrl)).slice(0, 500)
          : existing.contactUrl || "";
      const applyUrl =
        body.applyUrl != null
          ? sanitizeInput(String(body.applyUrl)).slice(0, 500)
          : existing.applyUrl || "";

      if (!contactEmail && !contactUrl && !applyUrl) {
        return NextResponse.json(
          {
            error:
              "Provide at least one contact method: email, contact URL, or apply URL",
          },
          { status: 400 }
        );
      }

      updates.title = title;
      updates.description = description;
      updates.companyName = companyName;
      updates.employmentType = employmentType;
      updates.location =
        body.location != null
          ? sanitizeInput(String(body.location)).slice(0, 120) || null
          : existing.location;
      updates.isRemote =
        body.isRemote != null ? Boolean(body.isRemote) : existing.isRemote;
      updates.salaryMin =
        body.salaryMin !== undefined
          ? typeof body.salaryMin === "number"
            ? body.salaryMin
            : body.salaryMin === null || body.salaryMin === ""
              ? null
              : Number(body.salaryMin) || null
          : existing.salaryMin;
      updates.salaryMax =
        body.salaryMax !== undefined
          ? typeof body.salaryMax === "number"
            ? body.salaryMax
            : body.salaryMax === null || body.salaryMax === ""
              ? null
              : Number(body.salaryMax) || null
          : existing.salaryMax;
      updates.salaryCurrency =
        body.salaryCurrency != null
          ? sanitizeInput(String(body.salaryCurrency)).slice(0, 8)
          : existing.salaryCurrency;
      updates.skills =
        body.skills != null ? skillsToJson(body) : existing.skills;
      updates.contactEmail = contactEmail || null;
      updates.contactUrl = contactUrl || null;
      updates.applyUrl = applyUrl || null;
    }

    const [job] = await db
      .update(marketplaceJob)
      .set(updates)
      .where(eq(marketplaceJob.id, id))
      .returning();

    return NextResponse.json({
      ok: true,
      job: { ...job, skills: parseSkills(job.skills) },
    });
  } catch (e) {
    console.error("[marketplace id PATCH]", e);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

/** Permanently delete a job (poster only) */
export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const session = await auth.api.getSession({ headers: _req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;

    const [existing] = await db
      .select({ id: marketplaceJob.id })
      .from(marketplaceJob)
      .where(
        and(
          eq(marketplaceJob.id, id),
          eq(marketplaceJob.postedByUserId, session.user.id)
        )
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await db.delete(marketplaceJob).where(eq(marketplaceJob.id, id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[marketplace id DELETE]", e);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
