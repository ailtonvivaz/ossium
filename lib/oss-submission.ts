/** Parse a GitHub repo URL or owner/name into "owner/name". */
export function parseGithubRepo(input: string): string | null {
  const raw = input.trim().replace(/\/+$/, "");
  if (!raw) return null;

  // owner/repo
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(raw)) {
    return raw;
  }

  try {
    const withProto = raw.startsWith("http") ? raw : `https://${raw}`;
    const url = new URL(withProto);
    if (!/^(www\.)?github\.com$/i.test(url.hostname)) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const name = parts[1].replace(/\.git$/i, "");
    if (!owner || !name) return null;
    return `${owner}/${name}`;
  } catch {
    return null;
  }
}

/** GitHub owner (user or org) from "owner/repo". */
export function githubRepoOwner(repo: string): string | null {
  const normalized = parseGithubRepo(repo) || repo.trim();
  const owner = normalized.split("/")[0]?.trim();
  if (!owner || !/^[a-zA-Z0-9_.-]+$/.test(owner)) return null;
  return owner;
}

/**
 * Default logo used in OSS.json when no custom logo was provided:
 * https://github.com/{owner}.png (GitHub avatar for the repo author/org).
 */
export function githubOwnerLogoUrl(repo: string): string {
  const owner = githubRepoOwner(repo);
  if (!owner) return "";
  return `https://github.com/${owner}.png`;
}

export type OssJsonEntry = {
  logo: string;
  company: string;
  repo: string;
  overrideLogo: "yes" | "no";
};

/**
 * Shape an admin/public submission row into an OSS.json entry.
 * - Custom logo (overrideLogo "yes" + URL) → use it, overrideLogo "yes"
 * - Otherwise → https://github.com/{owner}.png from repo author/org, overrideLogo "no"
 */
export function toOssJsonEntry(row: {
  company: string;
  repo: string;
  logo?: string | null;
  overrideLogo?: string | null;
}): OssJsonEntry {
  const repo = row.repo.trim();
  const storedLogo = row.logo?.trim() || "";
  const defaultLogo = githubOwnerLogoUrl(repo);
  // Only treat as custom when explicitly marked override and a non-default URL exists.
  const isCustom =
    row.overrideLogo === "yes" &&
    Boolean(storedLogo) &&
    storedLogo !== defaultLogo;

  return {
    logo: isCustom ? storedLogo : defaultLogo || storedLogo,
    company: row.company.trim(),
    repo,
    overrideLogo: isCustom ? "yes" : "no",
  };
}

export function formatAcceptedAsOssJson(
  rows: Array<{
    company: string;
    repo: string;
    logo?: string | null;
    overrideLogo?: string | null;
  }>
): string {
  const entries = rows.map(toOssJsonEntry);
  return JSON.stringify(entries, null, 2);
}
