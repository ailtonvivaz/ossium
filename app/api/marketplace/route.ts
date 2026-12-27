import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { claimedProject, marketplaceJob, user } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { listVerifiedClaimsForUser } from "@/lib/claims";
import { isMarketplaceEnabled } from "@/lib/feature-flags";
import { getRepoMetricsMap } from "@/lib/repo-metrics";
import { sanitizeInput } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMPLOYMENT = new Set([
  "full-time",
  "part-time",
  "contract",
  "internship",
  "freelance",
  "volunteer",
]);

function marketplaceLockedResponse() {
  return NextResponse.json(
    { error: "Marketplace is temporarily unavailable." },
    { status: 503 }
  );
}

/** List active marketplace jobs */
export async function GET(req: NextRequest) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const mine = req.nextUrl.searchParams.get("mine") === "1";
    const session = await auth.api.getSession({ headers: req.headers });

    if (mine) {
      if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const rows = await db
        .select({
          job: marketplaceJob,
          repoFullName: claimedProject.repoFullName,
        })
        .from(marketplaceJob)
        .innerJoin(
          claimedProject,
          eq(marketplaceJob.claimedProjectId, claimedProject.id)
        )
        .where(eq(marketplaceJob.postedByUserId, session.user.id))
        .orderBy(desc(marketplaceJob.createdAt));

      const metricsMap = await getRepoMetricsMap(
        rows.map((r) => r.repoFullName)
      );

      return NextResponse.json({
        jobs: rows.map((r) => {
          const key = r.repoFullName.toLowerCase();
          return {
            ...r.job,
            repoFullName: r.repoFullName,
            skills: parseSkills(r.job.skills),
            repoMetrics: metricsMap.get(key) ?? null,
          };
        }),
      });
    }

    const rows = await db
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
      .where(eq(marketplaceJob.status, "active"))
      .orderBy(desc(marketplaceJob.createdAt))
      .limit(100);

    const metricsMap = await getRepoMetricsMap(rows.map((r) => r.repoFullName));

    return NextResponse.json({
      jobs: rows.map((r) => {
        const key = r.repoFullName.toLowerCase();
        return {
          id: r.job.id,
          title: r.job.title,
          description: r.job.description,
          companyName: r.job.companyName,
          employmentType: r.job.employmentType,
          location: r.job.location,
          isRemote: r.job.isRemote,
          salaryMin: r.job.salaryMin,
          salaryMax: r.job.salaryMax,
          salaryCurrency: r.job.salaryCurrency,
          skills: parseSkills(r.job.skills),
          contactEmail: r.job.contactEmail,
          contactUrl: r.job.contactUrl,
          applyUrl: r.job.applyUrl,
          status: r.job.status,
          createdAt: r.job.createdAt,
          repoFullName: r.repoFullName,
          poster: {
            name: r.posterName,
            githubUsername: r.posterGithub,
            image: r.posterImage,
          },
          repoMetrics: metricsMap.get(key) ?? null,
        };
      }),
    });
  } catch (e) {
    console.error("[marketplace GET]", e);
    return NextResponse.json({ error: "Failed to load jobs" }, { status: 500 });
  }
}

/** Create a job — only if user has verified claims */
export async function POST(req: NextRequest) {
  if (!isMarketplaceEnabled()) return marketplaceLockedResponse();
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const claims = await listVerifiedClaimsForUser(session.user.id);
    if (claims.length === 0) {
      return NextResponse.json(
        {
          error:
            "Claim a project first before posting opportunities. Only verified project maintainers can hire here.",
        },
        { status: 403 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const claimedProjectId = sanitizeInput(String(body.claimedProjectId || ""));
    const title = sanitizeInput(String(body.title || "")).slice(0, 200);
    const description = String(body.description || "").trim().slice(0, 20000);
    const companyName = sanitizeInput(String(body.companyName || "")).slice(
      0,
      120
    );
    const employmentType = sanitizeInput(
      String(body.employmentType || "full-time")
    ).toLowerCase();
    const location = sanitizeInput(String(body.location || "")).slice(0, 120);
    const isRemote = Boolean(body.isRemote ?? true);
    const salaryMin =
      typeof body.salaryMin === "number" ? body.salaryMin : null;
    const salaryMax =
      typeof body.salaryMax === "number" ? body.salaryMax : null;
    const salaryCurrency = sanitizeInput(
      String(body.salaryCurrency || "USD")
    ).slice(0, 8);
    const contactEmail = sanitizeInput(String(body.contactEmail || "")).slice(
      0,
      200
    );
    const contactUrl = sanitizeInput(String(body.contactUrl || "")).slice(
      0,
      500
    );
    const applyUrl = sanitizeInput(String(body.applyUrl || "")).slice(0, 500);
    let skillsJson = "[]";
    if (Array.isArray(body.skills)) {
      skillsJson = JSON.stringify(
        body.skills
          .map((s) => sanitizeInput(String(s)).slice(0, 40))
          .filter(Boolean)
          .slice(0, 20)
      );
    } else if (typeof body.skills === "string") {
      skillsJson = JSON.stringify(
        body.skills
          .split(",")
          .map((s) => sanitizeInput(s).slice(0, 40))
          .filter(Boolean)
          .slice(0, 20)
      );
    }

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
    if (!contactEmail && !contactUrl && !applyUrl) {
      return NextResponse.json(
        {
          error:
            "Provide at least one contact method: email, contact URL, or apply URL",
        },
        { status: 400 }
      );
    }

    const ownsClaim = claims.some((c) => c.id === claimedProjectId);
    if (!ownsClaim) {
      return NextResponse.json(
        { error: "Invalid claimed project — you can only post for projects you claimed" },
        { status: 403 }
      );
    }

    const id = nanoid();
    const now = new Date();
    const [job] = await db
      .insert(marketplaceJob)
      .values({
        id,
        claimedProjectId,
        postedByUserId: session.user.id,
        title,
        description,
        companyName,
        employmentType,
        location: location || null,
        isRemote,
        salaryMin,
        salaryMax,
        salaryCurrency,
        skills: skillsJson,
        contactEmail: contactEmail || null,
        contactUrl: contactUrl || null,
        applyUrl: applyUrl || null,
        status: "active",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json({ ok: true, job });
  } catch (e) {
    console.error("[marketplace POST]", e);
    return NextResponse.json({ error: "Failed to create job" }, { status: 500 });
  }
}

function parseSkills(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
