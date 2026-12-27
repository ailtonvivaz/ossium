/**
 * Canonical owner/repo normalization for bot installs, bookmarks, and UI links.
 */

/** Strip GitHub URL noise and lowercase. Does not validate shape. */
export function normalizeRepoFullName(raw: string): string {
  return raw
    .trim()
    .replace(/\s/g, "")
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/$/, "")
    .toLowerCase();
}

/** True when string is a valid owner/repo slug after normalize. */
export function isValidRepoFullName(raw: string): boolean {
  return /^[\w.-]+\/[\w.-]+$/.test(normalizeRepoFullName(raw));
}

/**
 * Normalize + validate. Returns lowercase owner/repo or null if invalid.
 * Prefer this for user input and bookmark keys.
 */
export function parseRepoFullName(raw: string): string | null {
  const key = normalizeRepoFullName(raw);
  return /^[\w.-]+\/[\w.-]+$/.test(key) ? key : null;
}

export function parseOwnerRepo(
  fullName: string,
): { owner: string; repo: string } | null {
  const key = parseRepoFullName(fullName);
  if (!key) return null;
  const [owner, repo] = key.split("/");
  if (!owner || !repo) return null;
  return { owner, repo };
}
