import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { account, claimedProject, user } from "@/lib/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import {
  getUserGithubAccessToken,
  listVerifiedClaimsForUser,
  migrateGithubIdentityToUser,
  transferJobsForClaimIds,
  verifyRepoClaim,
} from "@/lib/claims";
import { getRepoMetricsMap } from "@/lib/repo-metrics";
import { sanitizeInput } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Normalize owner/repo for storage + lookup (GitHub paths are case-insensitive). */
function normalizeRepo(raw: string): string {
  return sanitizeInput(raw || "")
    .replace(/\s/g, "")
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .toLowerCase();
}

/** List claims — public verified map, or mine=1 for the signed-in user */
export async function GET(req: NextRequest) {
  try {
    const mine = req.nextUrl.searchParams.get("mine") === "1";
    if (mine) {
      const session = await auth.api.getSession({ headers: req.headers });
      if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      // Pull claims that still sit on an old ossium user under the same GitHub @login
      const [dbUser] = await db
        .select({ githubUsername: user.githubUsername })
        .from(user)
        .where(eq(user.id, session.user.id))
        .limit(1);
      const ghLogin =
        dbUser?.githubUsername ||
        (session.user as { githubUsername?: string | null }).githubUsername ||
        null;
      if (ghLogin) {
        const [ghAcc] = await db
          .select({ accountId: account.accountId })
          .from(account)
          .where(
            and(
              eq(account.userId, session.user.id),
              eq(account.providerId, "github")
            )
          )
          .limit(1);
        await migrateGithubIdentityToUser({
          toUserId: session.user.id,
          githubUsername: ghLogin,
          githubAccountId: ghAcc?.accountId || "__none__",
        });
      }
      const claims = await listVerifiedClaimsForUser(session.user.id);
      const metricsMap = await getRepoMetricsMap(
        claims.map((c) => c.repoFullName)
      );
      return NextResponse.json({
        claims: claims.map((c) => ({
          ...c,
          repoMetrics: metricsMap.get(c.repoFullName.toLowerCase()) ?? null,
        })),
      });
    }

    // Public map of verified repos (for home badges) — no auth required
    const rows = await db
      .select({
        repoFullName: claimedProject.repoFullName,
        claimId: claimedProject.id,
        githubUsername: claimedProject.githubUsername,
      })
      .from(claimedProject)
      .where(eq(claimedProject.status, "verified"));

    return NextResponse.json({
      claimed: rows.map((r) => ({
        repo: r.repoFullName,
        claimId: r.claimId,
        githubUsername: r.githubUsername,
      })),
    });
  } catch (e) {
    console.error("[claims GET]", e);
    return NextResponse.json({ error: "Failed to load claims" }, { status: 500 });
  }
}

/**
 * Claim an OSS catalog repo.
 * Body: { repo: "owner/name" }
 * Verifies via GitHub token: owner login match OR admin permission.
 *
 * If the repo was already claimed under a different ossium user (e.g. orphan
 * from a past GitHub-login session swap), a successful ownership check
 * transfers the claim to the current user.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { repo?: string };
    const repo = normalizeRepo(body.repo || "");
    if (!repo.includes("/")) {
      return NextResponse.json(
        { error: "Provide repo as owner/name" },
        { status: 400 }
      );
    }

    const token = await getUserGithubAccessToken(session.user.id);
    if (!token) {
      return NextResponse.json(
        {
          error:
            "Connect your GitHub account in Settings first (required to verify ownership).",
        },
        { status: 400 }
      );
    }

    // Always prove GitHub ownership for new claims and transfers.
    // verifyRepoClaim resolves renames/transfers and returns the canonical path.
    const verified = await verifyRepoClaim(token, repo);

    if (!verified.ok) {
      // Legacy lookup: keep alreadyClaimed/409 semantics for rows we couldn't verify
      const [stale] = await db
        .select()
        .from(claimedProject)
        .where(
          and(
            sql`lower(${claimedProject.repoFullName}) = ${repo}`,
            eq(claimedProject.status, "verified")
          )
        )
        .limit(1);

      if (stale && stale.userId === session.user.id) {
        return NextResponse.json({
          ok: true,
          alreadyClaimed: true,
          claim: stale,
        });
      }
      if (stale) {
        return NextResponse.json(
          {
            error:
              "This project is already claimed by another user. Only the GitHub owner/admin can reclaim it.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: verified.reason }, { status: 403 });
    }

    const canonicalRepo = verified.repo;

    // Match an existing claim under either the requested path or its
    // pre-rename/pre-transfer path so renamed projects migrate in place
    // instead of creating duplicates.
    const [existing] = await db
      .select()
      .from(claimedProject)
      .where(
        and(
          inArray(sql`lower(${claimedProject.repoFullName})`, [
            repo,
            canonicalRepo,
          ]),
          eq(claimedProject.status, "verified")
        )
      )
      .limit(1);

    // Keep user.githubUsername in sync with the verified GitHub identity
    await db
      .update(user)
      .set({
        githubUsername: verified.githubLogin,
        githubConnected: true,
        updatedAt: new Date(),
      })
      .where(eq(user.id, session.user.id));

    const now = new Date();

    if (existing && existing.userId === session.user.id) {
      if (existing.repoFullName.toLowerCase() !== canonicalRepo) {
        await db
          .update(claimedProject)
          .set({ repoFullName: canonicalRepo, updatedAt: now })
          .where(eq(claimedProject.id, existing.id));
        console.info(
          `[claims] migrated ${existing.repoFullName} → ${canonicalRepo} for user=${session.user.id}`
        );
      }
      return NextResponse.json({
        ok: true,
        alreadyClaimed: true,
        claim: { ...existing, repoFullName: canonicalRepo },
      });
    }

    // Transfer claim + any job posts for that repo to the user who proved owner/admin
    if (existing && existing.userId !== session.user.id) {
      const [claim] = await db
        .update(claimedProject)
        .set({
          userId: session.user.id,
          repoFullName: canonicalRepo,
          githubUsername: verified.githubLogin,
          verificationMethod: verified.method,
          status: "verified",
          updatedAt: now,
        })
        .where(eq(claimedProject.id, existing.id))
        .returning();

      const jobsMoved = await transferJobsForClaimIds(
        [existing.id],
        session.user.id
      );

      console.info(
        `[claims] transferred ${canonicalRepo} from user=${existing.userId} → ${session.user.id} (@${verified.githubLogin}), jobs=${jobsMoved}`
      );

      return NextResponse.json({
        ok: true,
        transferred: true,
        jobsTransferred: jobsMoved,
        claim,
      });
    }

    const id = nanoid();
    const [claim] = await db
      .insert(claimedProject)
      .values({
        id,
        userId: session.user.id,
        repoFullName: canonicalRepo,
        githubUsername: verified.githubLogin,
        verificationMethod: verified.method,
        status: "verified",
        claimedAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json({ ok: true, claim });
  } catch (e) {
    console.error("[claims POST]", e);
    return NextResponse.json({ error: "Failed to claim project" }, { status: 500 });
  }
}
