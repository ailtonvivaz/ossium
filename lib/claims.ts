import { db } from "@/lib/db";
import { account, claimedProject, marketplaceJob, user } from "@/lib/db/schema";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import OSS from "@/data/OSS.json";

export type OSSCatalogEntry = {
  repo: string;
  company?: string;
  logo?: string;
  /** Curated home-catalog category (see lib/oss-categories.ts) */
  category?: string;
};

/** All unique owner/repo keys from the OSS catalog. */
export function getCatalogRepoSet(): Set<string> {
  const set = new Set<string>();
  for (const entry of OSS as OSSCatalogEntry[]) {
    if (entry?.repo?.includes("/")) {
      set.add(entry.repo.toLowerCase());
    }
  }
  return set;
}

export function isInOssCatalog(repoFullName: string): boolean {
  return getCatalogRepoSet().has(repoFullName.trim().toLowerCase());
}

export function findCatalogEntry(repoFullName: string): OSSCatalogEntry | null {
  const key = repoFullName.trim().toLowerCase();
  return (
    (OSS as OSSCatalogEntry[]).find(
      (e) => e?.repo?.toLowerCase() === key
    ) ?? null
  );
}

/** User's GitHub OAuth access token from Better Auth account table. */
export async function getUserGithubAccessToken(
  userId: string
): Promise<string | null> {
  const [row] = await db
    .select({ accessToken: account.accessToken })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "github")))
    .limit(1);
  return row?.accessToken || null;
}

export type VerifyResult =
  | {
      ok: true;
      method: "owner" | "admin";
      githubLogin: string;
      /** Canonical owner/repo (lowercased) as GitHub reports it. Differs from the requested path when a repo was renamed or transferred. */
      repo: string;
    }
  | { ok: false; reason: string };

/**
 * Verify the authenticated GitHub user is allowed to claim this OSS repo.
 *
 * Steps (all required):
 * 1) Call GitHub as the signed-in user (their OAuth token).
 * 2) Load the repo from GitHub — follows renames/transfers, so full_name may
 *    differ from the requested path (GitHub 301s old paths to the new one).
 * 3) Repo must be in the ossium Top OSS catalog under its current OR former
 *    owner/repo path. Claims are always stored under the canonical path.
 * 4) Prove control of the repo:
 *    - personal: your GitHub login === repo.owner.login, OR
 *    - org/personal: GitHub returns permissions.admin === true for your token
 *      (you must be an admin on that repo).
 *
 * Anyone without owner/admin access gets rejected — they cannot claim someone else's OSS.
 */
export async function verifyRepoClaim(
  accessToken: string,
  repoFullName: string
): Promise<VerifyResult> {
  const full = repoFullName.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(full)) {
    return { ok: false, reason: "Invalid repository name (use owner/repo)" };
  }

  // 1) Who is the token?
  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "ossium-App",
    },
    cache: "no-store",
  });
  if (!userRes.ok) {
    return {
      ok: false,
      reason:
        "Could not read your GitHub identity. Connect GitHub in Settings and try again.",
    };
  }
  const ghUser = (await userRes.json()) as { login?: string };
  const login = ghUser.login?.trim();
  if (!login) {
    return { ok: false, reason: "GitHub username missing from your token" };
  }

  // 2) Load the repo from GitHub using the user's token (old paths redirect
  //    to the canonical one after a rename or org transfer)
  const repoRes = await fetch(`https://api.github.com/repos/${full}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "ossium-App",
    },
    cache: "no-store",
  });

  if (repoRes.status === 404) {
    return {
      ok: false,
      reason:
        "GitHub returned 404 for this repo with your token — you do not have access, or the name is wrong.",
    };
  }
  if (!repoRes.ok) {
    return {
      ok: false,
      reason: `GitHub rejected the check (${repoRes.status}). Try again later.`,
    };
  }

  const repo = (await repoRes.json()) as {
    full_name?: string;
    owner?: { login?: string; type?: string };
    permissions?: { admin?: boolean; push?: boolean; maintain?: boolean };
  };

  const requestedKey = full.toLowerCase();
  const canonical = (repo.full_name || "").toLowerCase();

  // 3) Must be a catalog project — blocks claiming random GitHub repos.
  //    Accept either the requested path or the canonical path so claims keep
  //    working across renames/transfers; ownership is always proven on the
  //    canonical repo below.
  if (!canonical || (!isInOssCatalog(requestedKey) && !isInOssCatalog(canonical))) {
    return {
      ok: false,
      reason: isInOssCatalog(requestedKey)
        ? `Repository name mismatch (catalog: ${full}, GitHub: ${repo.full_name || "unknown"})`
        : "This repository is not in the ossium Top OSS catalog, so it cannot be claimed here.",
    };
  }

  const ownerLogin = (repo.owner?.login || "").toLowerCase();
  const userLogin = login.toLowerCase();

  // 4a) Owner account is the same GitHub user (personal repos or user-owned)
  if (ownerLogin && ownerLogin === userLogin) {
    return { ok: true, method: "owner", githubLogin: login, repo: canonical };
  }

  // 4b) Org / shared repo: you must be an admin on this exact repo
  if (repo.permissions?.admin === true) {
    return { ok: true, method: "admin", githubLogin: login, repo: canonical };
  }

  return {
    ok: false,
    reason:
      "Verification failed: your GitHub login is not the owner of this repository and your token does not have admin permission on it. You cannot claim another person's OSS project.",
  };
}

export async function getVerifiedClaimMap(
  repoFullNames: string[]
): Promise<Map<string, { claimId: string; userId: string; githubUsername: string }>> {
  const map = new Map<
    string,
    { claimId: string; userId: string; githubUsername: string }
  >();
  if (repoFullNames.length === 0) return map;

  const rows = await db
    .select({
      id: claimedProject.id,
      userId: claimedProject.userId,
      repoFullName: claimedProject.repoFullName,
      githubUsername: claimedProject.githubUsername,
    })
    .from(claimedProject)
    .where(eq(claimedProject.status, "verified"));

  const want = new Set(repoFullNames.map((r) => r.toLowerCase()));
  for (const row of rows) {
    const key = row.repoFullName.toLowerCase();
    if (want.size === 0 || want.has(key)) {
      map.set(key, {
        claimId: row.id,
        userId: row.userId,
        githubUsername: row.githubUsername,
      });
    }
  }
  return map;
}

export async function listVerifiedClaimsForUser(userId: string) {
  return db
    .select()
    .from(claimedProject)
    .where(
      and(
        eq(claimedProject.userId, userId),
        eq(claimedProject.status, "verified")
      )
    );
}

/**
 * When a claim moves to a new ossium user, reassign all marketplace jobs
 * for those claims so "Manage posts" and ownership stay with the claim holder.
 */
export async function transferJobsForClaimIds(
  claimIds: string[],
  toUserId: string
): Promise<number> {
  if (claimIds.length === 0) return 0;
  const now = new Date();
  const moved = await db
    .update(marketplaceJob)
    .set({
      postedByUserId: toUserId,
      updatedAt: now,
    })
    .where(
      and(
        inArray(marketplaceJob.claimedProjectId, claimIds),
        ne(marketplaceJob.postedByUserId, toUserId)
      )
    )
    .returning({ id: marketplaceJob.id });

  if (moved.length > 0) {
    console.info(
      `[claims] transferred ${moved.length} job post(s) → user=${toUserId}`
    );
  }
  return moved.length;
}

/**
 * Move GitHub identity + claims (+ job posts) onto `toUserId`.
 *
 * Covers: claimed on account A, later connected the same GitHub to account B
 * (e.g. Google login). Also clears the username unique constraint on the old user
 * and drops the old GitHub OAuth account row so connect can finish cleanly.
 */
export async function migrateGithubIdentityToUser(opts: {
  toUserId: string;
  githubUsername: string;
  githubAccountId: string;
}): Promise<{
  transferredClaims: number;
  transferredJobs: number;
  clearedUsers: number;
}> {
  const { toUserId, githubUsername, githubAccountId } = opts;
  const loginLower = githubUsername.toLowerCase();
  const now = new Date();
  let clearedUsers = 0;

  // Other users holding this @username (unique column)
  const othersWithName = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        sql`lower(${user.githubUsername}) = ${loginLower}`,
        ne(user.id, toUserId)
      )
    );

  await Promise.all(
    othersWithName.map(async (o) => {
      await db
        .update(user)
        .set({
          githubUsername: null,
          githubConnected: false,
          lastGithubSync: null,
          updatedAt: now,
        })
        .where(eq(user.id, o.id));
      clearedUsers += 1;
    }),
  );

  // Old better-auth github account rows for this GitHub user id
  const orphanAccounts = await db
    .select({ id: account.id, userId: account.userId })
    .from(account)
    .where(
      and(
        eq(account.providerId, "github"),
        eq(account.accountId, githubAccountId),
        ne(account.userId, toUserId)
      )
    );

  const orphanUserIds = new Set(orphanAccounts.map((a) => a.userId));
  await Promise.all(
    orphanAccounts.map(async (acc) => {
      await db.delete(account).where(eq(account.id, acc.id));
    }),
  );

  // Claims under this GitHub login, or under orphan user ids that held the OAuth link
  const transferred = await db
    .update(claimedProject)
    .set({
      userId: toUserId,
      githubUsername,
      updatedAt: now,
    })
    .where(
      and(
        eq(claimedProject.status, "verified"),
        ne(claimedProject.userId, toUserId),
        orphanUserIds.size > 0
          ? sql`(
              lower(${claimedProject.githubUsername}) = ${loginLower}
              OR ${claimedProject.userId} IN (${sql.join(
                [...orphanUserIds].map((id) => sql`${id}`),
                sql`, `
              )})
            )`
          : sql`lower(${claimedProject.githubUsername}) = ${loginLower}`
      )
    )
    .returning({ id: claimedProject.id });

  // Jobs for those claims move with the claim holder
  const claimIds = transferred.map((c) => c.id);
  let transferredJobs = await transferJobsForClaimIds(claimIds, toUserId);

  // Jobs still attributed to orphan accounts (e.g. poster id out of sync)
  if (orphanUserIds.size > 0) {
    const extra = await db
      .update(marketplaceJob)
      .set({ postedByUserId: toUserId, updatedAt: now })
      .where(inArray(marketplaceJob.postedByUserId, [...orphanUserIds]))
      .returning({ id: marketplaceJob.id });
    transferredJobs += extra.length;
  }

  // Also clear github on orphan user ids that still show connected
  await Promise.all(
    [...orphanUserIds].map(async (oid) => {
      if (othersWithName.some((o) => o.id === oid)) return;
      await db
        .update(user)
        .set({
          githubUsername: null,
          githubConnected: false,
          lastGithubSync: null,
          updatedAt: now,
        })
        .where(eq(user.id, oid));
      clearedUsers += 1;
    }),
  );

  if (transferred.length > 0) {
    console.info(
      `[claims] migrated ${transferred.length} claim(s), ${transferredJobs} job(s) → user=${toUserId} @${githubUsername}`
    );
  }

  return {
    transferredClaims: transferred.length,
    transferredJobs,
    clearedUsers,
  };
}
