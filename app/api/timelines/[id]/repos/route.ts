import { NextRequest, NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { customTimeline, customTimelineRepo } from "@/lib/db/schema";
import { parseOwnerRepo } from "@/lib/github/repo-name";
import {
  getTimelineLimits,
  parseRepoInput,
  repoMetaFromBody,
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

/** POST — add repo(s). Body: { repoFullName, ...meta } or { repos: [...] } */
export async function POST(req: NextRequest, ctx: Ctx) {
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
    const timeline = await getOwnedTimeline(id, userId);
    if (!timeline) {
      return NextResponse.json({ error: "Timeline not found" }, { status: 404 });
    }

    const [countRow] = await db
      .select({ n: count() })
      .from(customTimelineRepo)
      .where(eq(customTimelineRepo.timelineId, id));
    let remaining = Math.max(
      0,
      limits.maxReposPerTimeline - Number(countRow?.n ?? 0),
    );

    const body = await req.json().catch(() => ({}));
    const now = new Date();
    const added: string[] = [];
    const skipped: string[] = [];

    const items: Record<string, unknown>[] = Array.isArray(body.repos)
      ? (body.repos as unknown[]).map((raw) =>
          typeof raw === "string"
            ? { repoFullName: raw }
            : (raw as Record<string, unknown>),
        )
      : [body as Record<string, unknown>];

    for (const item of items) {
      if (remaining <= 0) {
        skipped.push(String(item.repoFullName || item.repo || ""));
        continue;
      }
      const key = parseRepoInput(
        String(item.repoFullName || item.repo || ""),
      );
      const parts = key ? parseOwnerRepo(key) : null;
      if (!key || !parts) {
        return NextResponse.json(
          {
            error: "Invalid repository. Use owner/repo.",
            code: "INVALID_REPO",
          },
          { status: 400 },
        );
      }

      const meta = repoMetaFromBody(item, key);
      try {
        const inserted = await db
          .insert(customTimelineRepo)
          .values({
            id: nanoid(),
            timelineId: id,
            repoFullName: key,
            repoOwner: parts.owner,
            repoName: parts.repo,
            ...meta,
            sortOrder: Number(countRow?.n ?? 0) + added.length,
            createdAt: now,
          })
          .onConflictDoNothing({
            target: [
              customTimelineRepo.timelineId,
              customTimelineRepo.repoFullName,
            ],
          })
          .returning({ id: customTimelineRepo.id, repoFullName: customTimelineRepo.repoFullName });

        if (inserted.length > 0) {
          added.push(key);
          remaining--;
        } else {
          skipped.push(key);
        }
      } catch {
        skipped.push(key);
      }
    }

    if (added.length === 0 && remaining <= 0 && items.length > 0) {
      return NextResponse.json(
        {
          error: `Repo limit reached (${limits.maxReposPerTimeline} per timeline). Remove some to add more.`,
          code: "REPO_LIMIT",
          limits,
        },
        { status: 403 },
      );
    }

    if (added.length === 0 && items.length === 1) {
      // already present
      return NextResponse.json({
        ok: true,
        already: true,
        added: [],
        skipped,
      });
    }

    await db
      .update(customTimeline)
      .set({ updatedAt: now })
      .where(eq(customTimeline.id, id));

    const repos = await db
      .select()
      .from(customTimelineRepo)
      .where(eq(customTimelineRepo.timelineId, id));

    return NextResponse.json({
      ok: true,
      added,
      skipped,
      repoCount: repos.length,
      repos: repos.map((r) => ({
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
      })),
    });
  } catch (e) {
    console.error("[timelines repos POST]", e);
    return NextResponse.json(
      { error: "Failed to add repository" },
      { status: 500 },
    );
  }
}

/** DELETE — remove by ?repo=owner/repo */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  try {
    const userId = await requireUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const timeline = await getOwnedTimeline(id, userId);
    if (!timeline) {
      return NextResponse.json({ error: "Timeline not found" }, { status: 404 });
    }

    let raw =
      req.nextUrl.searchParams.get("repo") ||
      req.nextUrl.searchParams.get("repoFullName") ||
      "";
    if (!raw) {
      const body = await req.json().catch(() => ({}));
      raw = String(body.repoFullName || body.repo || "");
    }
    const key = parseRepoInput(raw);
    if (!key) {
      return NextResponse.json({ error: "Invalid repository" }, { status: 400 });
    }

    await db
      .delete(customTimelineRepo)
      .where(
        and(
          eq(customTimelineRepo.timelineId, id),
          eq(customTimelineRepo.repoFullName, key),
        ),
      );

    await db
      .update(customTimeline)
      .set({ updatedAt: new Date() })
      .where(eq(customTimeline.id, id));

    return NextResponse.json({ ok: true, removed: key });
  } catch (e) {
    console.error("[timelines repos DELETE]", e);
    return NextResponse.json(
      { error: "Failed to remove repository" },
      { status: 500 },
    );
  }
}
