/**
 * OSS Repository Legitimacy Filter
 *
 * Shared logic to determine whether a repository qualifies as a "genuine"
 * open source project (as opposed to a personal/spam/low-quality repo).
 *
 * Used by both the Issues page and the Bounties page.
 */

export interface RepoMetadata {
  language: string | null;
  license: { key: string; name: string } | null;
  description: string | null;
  archived: boolean;
  disabled: boolean;
  fork: boolean;
  stargazers_count: number;
  has_readme: boolean;
}

/**
 * Fetches rich repository metadata used for OSS project verification.
 */
export async function fetchRepoMetadata(
  owner: string,
  repo: string,
  token: string
): Promise<RepoMetadata | null> {
  try {
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
      next: { revalidate: 3600 },
    });

    if (!repoRes.ok) return null;

    const repoData = await repoRes.json();

    const hasLicense = !!(repoData.license && repoData.license.key);
    const hasDecentDesc = !!(repoData.description && repoData.description.trim().length >= 12);

    // Only fetch README if we need it as a signal (performance optimization)
    let has_readme = false;
    if (!hasLicense || !hasDecentDesc) {
      try {
        const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
          },
        });
        has_readme = readmeRes.ok;
      } catch {
        has_readme = false;
      }
    } else {
      has_readme = true;
    }

    return {
      language: repoData.language || null,
      license: repoData.license || null,
      description: repoData.description || null,
      archived: !!repoData.archived,
      disabled: !!repoData.disabled,
      fork: !!repoData.fork,
      stargazers_count: repoData.stargazers_count || 0,
      has_readme,
    };
  } catch (error) {
    console.error(`Error fetching repo metadata for ${owner}/${repo}:`, error);
    return null;
  }
}

/**
 * Determines if a repository qualifies as a genuine open source project.
 *
 * We use a "2 out of 3 signals" approach:
 * - Has a declared OSS license
 * - Has a README file
 * - Has a reasonable project description
 *
 * Combined with basic health checks.
 */
export function isValidOpenSourceRepo(
  meta: RepoMetadata | null | undefined
): boolean {
  if (!meta) return false;

  if (meta.archived || meta.disabled) return false;

  const hasLicense = !!(meta.license && meta.license.key);
  const hasReadme = meta.has_readme;
  const hasDecentDescription =
    !!(meta.description && meta.description.trim().length >= 12);

  const signals = [hasLicense, hasReadme, hasDecentDescription].filter(Boolean).length;

  return signals >= 2;
}
