import { NextRequest, NextResponse } from "next/server";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ossRepoBookmark } from "@/lib/db/schema";
import { parseOwnerRepo, parseRepoFullName } from "@/lib/github/repo-name";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BOOKMARKS = 200;
const MAX_CHECK = 100;
const MAX_BULK = MAX_BOOKMARKS;

async function requireUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}

async function countUserBookmarks(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(ossRepoBookmark)
    .where(eq(ossRepoBookmark.userId, userId));
  return Number(row?.n ?? 0);
}

function clipStr(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  return t.slice(0, max);
}

function clipStars(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.max(0, Math.floor(v));
}

function serialize(row: typeof ossRepoBookmark.$inferSelect) {
  return {
    id: row.id,
    repoFullName: row.repoFullName,
    repoOwner: row.repoOwner,
    repoName: row.repoName,
    description: row.description,
    language: row.language,
    stargazersCount: row.stargazersCount,
    logoUrl: row.logoUrl,
    htmlUrl: row.htmlUrl || `https://github.com/${row.repoFullName}`,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
  };
}

type MetaIn = Record<string, unknown>;

function metaFromBody(item: MetaIn, key: string) {
  return {
    description: clipStr(item.description, 500),
    language: clipStr(item.language, 80),
    stargazersCount: clipStars(item.stargazersCount),
    logoUrl: clipStr(item.logoUrl, 500),
    htmlUrl: clipStr(item.htmlUrl, 500) || `https://github.com/${key}`,
  };
}

/** GET — list bookmarks, or ?repos=a/b,c/d for membership check */
export async function GET(req: NextRequest) {
  try {
    const userId = await requireUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const reposParam = req.nextUrl.searchParams.get("repos");
    if (reposParam != null) {
      const keys = reposParam
        .split(",")
        .map((s) => parseRepoFullName(s))
        .filter((s): s is string => Boolean(s))
        .slice(0, MAX_CHECK);

      if (keys.length === 0) {
        return NextResponse.json({ bookmarked: [] as string[] });
      }

      const rows = await db
        .select({ repoFullName: ossRepoBookmark.repoFullName })
        .from(ossRepoBookmark)
        .where(
          and(
            eq(ossRepoBookmark.userId, userId),
            inArray(ossRepoBookmark.repoFullName, keys),
          ),
        );

      return NextResponse.json({
        bookmarked: rows.map((r) => r.repoFullName),
      });
    }

    const rows = await db
      .select()
      .from(ossRepoBookmark)
      .where(eq(ossRepoBookmark.userId, userId))
      .orderBy(desc(ossRepoBookmark.createdAt));

    return NextResponse.json({
      bookmarks: rows.map(serialize),
      count: rows.length,
      max: MAX_BOOKMARKS,
    });
  } catch (e) {
    console.error("[bookmarks GET]", e);
    return NextResponse.json(
      { error: "Failed to load bookmarks" },
      { status: 500 },
    );
  }
}

/** POST — add bookmark(s). Body: { repoFullName, ...meta } or { repos: [...] } for migrate */
export async function POST(req: NextRequest) {
  try {
    const userId = await requireUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));

    // Bulk import (localStorage migrate)
    if (Array.isArray(body.repos)) {
      const existingN = await countUserBookmarks(userId);
      let remaining = Math.max(0, MAX_BOOKMARKS - existingN);
      let added = 0;
      const now = new Date();
      const repos = (body.repos as unknown[]).slice(0, MAX_BULK);

      for (const raw of repos) {
        if (remaining <= 0) break;
        const item =
          typeof raw === "string"
            ? { repoFullName: raw }
            : (raw as MetaIn);
        const key = parseRepoFullName(
          String(item.repoFullName || (typeof raw === "string" ? raw : "") || ""),
        );
        const parts = key ? parseOwnerRepo(key) : null;
        if (!parts || !key) continue;

        const meta = metaFromBody(item, key);
        try {
          const inserted = await db
            .insert(ossRepoBookmark)
            .values({
              id: nanoid(),
              userId,
              repoFullName: key,
              repoOwner: parts.owner,
              repoName: parts.repo,
              ...meta,
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoNothing({
              target: [ossRepoBookmark.userId, ossRepoBookmark.repoFullName],
            })
            .returning({ id: ossRepoBookmark.id });
          if (inserted.length > 0) {
            added++;
            remaining--;
          }
        } catch {
          /* skip bad rows */
        }
      }

      return NextResponse.json({ ok: true, added, migrated: true });
    }

    const key = parseRepoFullName(
      String(body.repoFullName || body.repo || ""),
    );
    const parts = key ? parseOwnerRepo(key) : null;
    if (!parts || !key) {
      return NextResponse.json(
        { error: "Invalid repository. Use owner/repo." },
        { status: 400 },
      );
    }

    const existingN = await countUserBookmarks(userId);
    if (existingN >= MAX_BOOKMARKS) {
      return NextResponse.json(
        {
          error: `Bookmark limit reached (${MAX_BOOKMARKS}). Remove some to add more.`,
          code: "BOOKMARK_LIMIT",
        },
        { status: 403 },
      );
    }

    const meta = metaFromBody(body as MetaIn, key);
    const now = new Date();
    const id = nanoid();

    const inserted = await db
      .insert(ossRepoBookmark)
      .values({
        id,
        userId,
        repoFullName: key,
        repoOwner: parts.owner,
        repoName: parts.repo,
        ...meta,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({
        target: [ossRepoBookmark.userId, ossRepoBookmark.repoFullName],
      })
      .returning({ id: ossRepoBookmark.id });

    if (inserted.length === 0) {
      // Already bookmarked (race or double-click)
      const [existing] = await db
        .select({ id: ossRepoBookmark.id })
        .from(ossRepoBookmark)
        .where(
          and(
            eq(ossRepoBookmark.userId, userId),
            eq(ossRepoBookmark.repoFullName, key),
          ),
        )
        .limit(1);
      return NextResponse.json({
        ok: true,
        bookmarked: true,
        already: true,
        id: existing?.id ?? null,
      });
    }

    // Post-insert cap re-check (concurrent POSTs)
    const afterN = await countUserBookmarks(userId);
    if (afterN > MAX_BOOKMARKS) {
      await db
        .delete(ossRepoBookmark)
        .where(eq(ossRepoBookmark.id, inserted[0].id));
      return NextResponse.json(
        {
          error: `Bookmark limit reached (${MAX_BOOKMARKS}). Remove some to add more.`,
          code: "BOOKMARK_LIMIT",
        },
        { status: 403 },
      );
    }

    return NextResponse.json({
      ok: true,
      bookmarked: true,
      id: inserted[0].id,
    });
  } catch (e) {
    console.error("[bookmarks POST]", e);
    return NextResponse.json(
      { error: "Failed to save bookmark" },
      { status: 500 },
    );
  }
}

/** DELETE — remove by ?repo=owner/repo or body.repoFullName */
export async function DELETE(req: NextRequest) {
  try {
    const userId = await requireUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let raw =
      req.nextUrl.searchParams.get("repo") ||
      req.nextUrl.searchParams.get("repoFullName") ||
      "";
    if (!raw) {
      const body = await req.json().catch(() => ({}));
      raw = String(body.repoFullName || body.repo || "");
    }

    const key = parseRepoFullName(raw);
    if (!key) {
      return NextResponse.json({ error: "Invalid repository" }, { status: 400 });
    }

    await db
      .delete(ossRepoBookmark)
      .where(
        and(
          eq(ossRepoBookmark.userId, userId),
          eq(ossRepoBookmark.repoFullName, key),
        ),
      );

    return NextResponse.json({ ok: true, bookmarked: false });
  } catch (e) {
    console.error("[bookmarks DELETE]", e);
    return NextResponse.json(
      { error: "Failed to remove bookmark" },
      { status: 500 },
    );
  }
}
