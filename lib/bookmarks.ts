/** Client + server helpers for OSS repo bookmarks */

import {
  normalizeRepoFullName,
  parseOwnerRepo,
  parseRepoFullName,
} from "@/lib/github/repo-name";

export const LOCAL_BOOKMARK_KEY = "ossium:bookmarked-repos";

// Re-export canonical repo naming
export { normalizeRepoFullName, parseOwnerRepo, parseRepoFullName };

/** @deprecated use parseRepoFullName — kept as alias for call sites expecting null on invalid */
export function normalizeRepoKey(raw: string): string | null {
  return parseRepoFullName(raw);
}

export function loadLocalBookmarks(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(LOCAL_BOOKMARK_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(
      Array.isArray(arr)
        ? (arr.map((s) => parseRepoFullName(s)).filter(Boolean) as string[])
        : [],
    );
  } catch {
    return new Set();
  }
}

export function saveLocalBookmarks(set: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_BOOKMARK_KEY, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
}

export function clearLocalBookmarks() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LOCAL_BOOKMARK_KEY);
  } catch {
    /* ignore */
  }
}

export type BookmarkPayload = {
  repoFullName: string;
  description?: string | null;
  language?: string | null;
  stargazersCount?: number | null;
  logoUrl?: string | null;
  htmlUrl?: string | null;
};

export type BookmarkRow = {
  id: string;
  repoFullName: string;
  repoOwner: string;
  repoName: string;
  description: string | null;
  language: string | null;
  stargazersCount: number | null;
  logoUrl: string | null;
  htmlUrl: string | null;
  createdAt: string;
};

/** Build list rows from local key set (guest bookmarks page). */
export function localBookmarkRows(keys: Set<string>): BookmarkRow[] {
  const now = new Date().toISOString();
  const rows: BookmarkRow[] = [];
  for (const key of keys) {
    const parts = parseOwnerRepo(key);
    if (!parts) continue;
    rows.push({
      id: `local:${key}`,
      repoFullName: key,
      repoOwner: parts.owner,
      repoName: parts.repo,
      description: null,
      language: null,
      stargazersCount: null,
      logoUrl: `https://github.com/${parts.owner}.png`,
      htmlUrl: `https://github.com/${key}`,
      createdAt: now,
    });
  }
  return rows.sort((a, b) => a.repoFullName.localeCompare(b.repoFullName));
}
