import { NextRequest, NextResponse } from "next/server";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { customTimeline, customTimelineRepo } from "@/lib/db/schema";
import {
  clipStr,
  getTimelineLimits,
  normalizeTimelineName,
  parseRepoInput,
  repoMetaFromBody,
  TIMELINE_DESC_MAX,
  TIMELINE_LIMITS,
  TIMELINE_NAME_MAX,
  toIso,
} from "@/lib/timelines";
import { parseOwnerRepo } from "@/lib/github/repo-name";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Session user fields used for timeline premium gates */
type ExtendedUser = {
  id: string;
  isPremium?: boolean;
};

async function requireSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return null;
  return session;
}

/** GET — list current user's timelines with repo counts */
export async function GET() {
  try {
    const session = await requireSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const user = session.user as ExtendedUser;
    const userId = user.id;
    const isPremium = user.isPremium ?? false;
    const limits = getTimelineLimits(isPremium);

    const rows = await db
      .select()
      .from(customTimeline)
      .where(eq(customTimeline.userId, userId))
      .orderBy(desc(customTimeline.updatedAt));

    const ids = rows.map((r) => r.id);
    const repoCounts = new Map<string, number>();
    if (ids.length > 0) {
      const counts = await db
        .select({
          timelineId: customTimelineRepo.timelineId,
          n: count(),
        })
        .from(customTimelineRepo)
        .where(inArray(customTimelineRepo.timelineId, ids))
        .groupBy(customTimelineRepo.timelineId);
      for (const c of counts) {
        repoCounts.set(c.timelineId, Number(c.n));
      }
    }

    return NextResponse.json({
      timelines: rows.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        repoCount: repoCounts.get(r.id) ?? 0,
        createdAt: toIso(r.createdAt),
        updatedAt: toIso(r.updatedAt),
      })),
      count: rows.length,
      limits: {
        maxTimelines: limits.maxTimelines,
        maxReposPerTimeline: limits.maxReposPerTimeline,
      },
      isPremium,
    });
  } catch (e) {
    console.error("[timelines GET]", e);
    return NextResponse.json(
      { error: "Failed to load timelines" },
      { status: 500 },
    );
  }
}

/** POST — create timeline. Body: { name, description?, repos?: string[] | objects } */
export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const user = session.user as ExtendedUser;
    const userId = user.id;
    const isPremium = user.isPremium ?? false;
    const limits = getTimelineLimits(isPremium);

    const body = await req.json().catch(() => ({}));
    const name = normalizeTimelineName(body.name);
    if (!name) {
      return NextResponse.json(
        {
          error: `Name is required (1–${TIMELINE_NAME_MAX} characters)`,
          code: "INVALID_NAME",
        },
        { status: 400 },
      );
    }
    const description = clipStr(body.description, TIMELINE_DESC_MAX);

    const [existingCount] = await db
      .select({ n: count() })
      .from(customTimeline)
      .where(eq(customTimeline.userId, userId));
    const n = Number(existingCount?.n ?? 0);
    if (n >= limits.maxTimelines) {
      return NextResponse.json(
        {
          error: `Timeline limit reached (${limits.maxTimelines}). Delete one to create another.`,
          code: "TIMELINE_LIMIT",
          limits,
          isPremium,
        },
        { status: 403 },
      );
    }

    // Unique name per user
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

    const now = new Date();
    const id = nanoid();
    await db.insert(customTimeline).values({
      id,
      userId,
      name,
      description,
      createdAt: now,
      updatedAt: now,
    });

    // Optional initial repos
    const rawRepos: unknown[] = Array.isArray(body.repos) ? body.repos : [];
    let added = 0;
    const seen = new Set<string>();
    for (const raw of rawRepos) {
      if (added >= limits.maxReposPerTimeline) break;
      const item =
        typeof raw === "string"
          ? { repoFullName: raw }
          : (raw as Record<string, unknown>);
      const key = parseRepoInput(
        String(item.repoFullName || item.repo || raw || ""),
      );
      const parts = key ? parseOwnerRepo(key) : null;
      if (!key || !parts || seen.has(key)) continue;
      seen.add(key);
      const meta = repoMetaFromBody(item, key);
      try {
        await db.insert(customTimelineRepo).values({
          id: nanoid(),
          timelineId: id,
          repoFullName: key,
          repoOwner: parts.owner,
          repoName: parts.repo,
          ...meta,
          sortOrder: added,
          createdAt: now,
        });
        added++;
      } catch {
        /* skip conflicts */
      }
    }

    return NextResponse.json(
      {
        ok: true,
        timeline: {
          id,
          name,
          description,
          repoCount: added,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (e) {
    console.error("[timelines POST]", e);
    return NextResponse.json(
      { error: "Failed to create timeline" },
      { status: 500 },
    );
  }
}
