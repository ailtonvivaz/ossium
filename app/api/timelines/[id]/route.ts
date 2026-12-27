import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { customTimeline, customTimelineRepo } from "@/lib/db/schema";
import {
  clipStr,
  getTimelineLimits,
  normalizeTimelineName,
  TIMELINE_DESC_MAX,
  toIso,
} from "@/lib/timelines";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

type ExtendedUser = {
  id: string;
  isPremium?: boolean;
};

async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return null;
  return session;
}

async function requireUserId() {
  const session = await requireSession();
  return session?.user?.id ?? null;
}

async function getOwnedTimeline(id: string, userId: string) {
  const [row] = await db
    .select()
    .from(customTimeline)
    .where(
      and(eq(customTimeline.id, id), eq(customTimeline.userId, userId)),
    )
    .limit(1);
  return row ?? null;
}

function serializeRepo(r: typeof customTimelineRepo.$inferSelect) {
  return {
    id: r.id,
    repoFullName: r.repoFullName,
    repoOwner: r.repoOwner,
    repoName: r.repoName,
    description: r.description,
    language: r.language,
    stargazersCount: r.stargazersCount,
    logoUrl: r.logoUrl || `https://github.com/${r.repoOwner}.png`,
    htmlUrl: r.htmlUrl || `https://github.com/${r.repoFullName}`,
    sortOrder: r.sortOrder,
    createdAt: toIso(r.createdAt),
  };
}

/** GET — timeline detail with repos */
export async function GET(_req: NextRequest, ctx: Ctx) {
  try {
    const session = await requireSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const user = session.user as ExtendedUser;
    const userId = user.id;
    const isPremium = user.isPremium ?? false;
    const limits = getTimelineLimits(isPremium);

    const { id } = await ctx.params;
    const row = await getOwnedTimeline(id, userId);
    if (!row) {
      return NextResponse.json({ error: "Timeline not found" }, { status: 404 });
    }

    const repos = await db
      .select()
      .from(customTimelineRepo)
      .where(eq(customTimelineRepo.timelineId, id))
      .orderBy(asc(customTimelineRepo.sortOrder), asc(customTimelineRepo.createdAt));

    return NextResponse.json({
      timeline: {
        id: row.id,
        name: row.name,
        description: row.description,
        repoCount: repos.length,
        repos: repos.map(serializeRepo),
        createdAt: toIso(row.createdAt),
        updatedAt: toIso(row.updatedAt),
      },
      limits: {
        maxTimelines: limits.maxTimelines,
        maxReposPerTimeline: limits.maxReposPerTimeline,
      },
      isPremium,
    });
  } catch (e) {
    console.error("[timelines/[id] GET]", e);
    return NextResponse.json(
      { error: "Failed to load timeline" },
      { status: 500 },
    );
  }
}

/** PATCH — update name / description */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    const userId = await requireUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const row = await getOwnedTimeline(id, userId);
    if (!row) {
      return NextResponse.json({ error: "Timeline not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const updates: {
      name?: string;
      description?: string | null;
      updatedAt: Date;
    } = { updatedAt: new Date() };

    if (body.name !== undefined) {
      const name = normalizeTimelineName(body.name);
      if (!name) {
        return NextResponse.json(
          { error: "Invalid name", code: "INVALID_NAME" },
          { status: 400 },
        );
      }
      if (name !== row.name) {
        const [dup] = await db
          .select({ id: customTimeline.id })
          .from(customTimeline)
          .where(
            and(
              eq(customTimeline.userId, userId),
              eq(customTimeline.name, name),
            ),
          )
          .limit(1);
        if (dup) {
          return NextResponse.json(
            { error: "You already have a timeline with this name", code: "NAME_TAKEN" },
            { status: 409 },
          );
        }
      }
      updates.name = name;
    }

    if (body.description !== undefined) {
      updates.description =
        body.description === null || body.description === ""
          ? null
          : clipStr(body.description, TIMELINE_DESC_MAX);
    }

    await db
      .update(customTimeline)
      .set(updates)
      .where(eq(customTimeline.id, id));

    const [updated] = await db
      .select()
      .from(customTimeline)
      .where(eq(customTimeline.id, id))
      .limit(1);

    return NextResponse.json({
      ok: true,
      timeline: {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        createdAt: toIso(updated.createdAt),
        updatedAt: toIso(updated.updatedAt),
      },
    });
  } catch (e) {
    console.error("[timelines/[id] PATCH]", e);
    return NextResponse.json(
      { error: "Failed to update timeline" },
      { status: 500 },
    );
  }
}

/** DELETE — remove timeline and its repos (cascade) */
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    const userId = await requireUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const row = await getOwnedTimeline(id, userId);
    if (!row) {
      return NextResponse.json({ error: "Timeline not found" }, { status: 404 });
    }

    await db.delete(customTimeline).where(eq(customTimeline.id, id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[timelines/[id] DELETE]", e);
    return NextResponse.json(
      { error: "Failed to delete timeline" },
      { status: 500 },
    );
  }
}
