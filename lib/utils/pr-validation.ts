/**
 * PR Validation Algorithm
 * 
 * This module contains the algorithm to detect valid open source contributions
 * and filter out spam/fake PRs that users might create to game the leaderboard.
 */

interface PRValidationData {
    // PR metadata
    repoOwner: string;
    repoName: string;
    author: string | null;
    additions: number | null;
    deletions: number | null;
    changedFiles: number | null;
    commits: number | null;
    state: string;
    mergedAt: string | null;
    createdAt: Date | string;
    title: string;

    // User context
    userGithubUsername: string | null;

    // Additional context for validation
    repoData?: {
        owner: string;
        name: string;
        isPrivate: boolean;
        isFork: boolean;
        stargazersCount: number;
        forksCount: number;
        isArchived: boolean;
        createdAt: string;
    };

    // User's recent PRs for pattern detection
    recentPRs?: Array<{
        repoOwner: string;
        repoName: string;
        createdAt: Date | string;
        additions: number | null;
        deletions: number | null;
    }>;
}

interface ValidationResult {
    isValid: boolean;
    reason?: string;
    score: number; // 0-100, higher is better
}

/**
 * Main validation function
 */
export async function validatePRForLeaderboard(
    prData: PRValidationData): Promise<ValidationResult> {
    let score = 100;
    const reasons: string[] = [];

    // 1. PR must be merged (only merged PRs count for leaderboard)
    if (prData.state !== 'merged' || !prData.mergedAt) {
        return {
            isValid: false,
            reason: 'PR is not merged',
            score: 0
        };
    }

    // Bonus: If PR is merged, it was approved by maintainer - give it a boost
    // This makes the algorithm more lenient for merged PRs
    score += 15; // Merged PRs get a bonus since they were approved

    // 2. Check if PR is to user's own repository (self-contribution)
    if (prData.userGithubUsername &&
        prData.repoOwner.toLowerCase() === prData.userGithubUsername.toLowerCase()) {
        return {
            isValid: false,
            reason: 'PR is to user\'s own repository (self-contribution)',
            score: 0
        };
    }

    // 3. Check for meaningful changes (minimum threshold) - More lenient
    const totalChanges = (prData.additions || 0) + (prData.deletions || 0);
    if (totalChanges === 0) {
        score -= 20; // Only penalize if absolutely no changes
        reasons.push('No changes detected');
    } else if (totalChanges < 5) {
        score -= 10; // Small penalty for very tiny changes
        reasons.push('Very small changes (< 5 lines)');
    } else if (totalChanges < 20) {
        score -= 5; // Minimal penalty for small changes
        reasons.push('Small changes (< 20 lines)');
    }

    // 4. Check for minimum commits - More lenient (commits might not always be available)
    if ((prData.commits || 0) === 0) {
        score -= 5; // Small penalty, not critical
        reasons.push('No commits detected');
    }

    // 5. Check for changed files - More lenient
    if ((prData.changedFiles || 0) === 0) {
        score -= 5; // Small penalty
        reasons.push('No files changed');
    }

    // 6. Pattern detection: Too many PRs in short time (spam pattern)
    if (prData.recentPRs && prData.recentPRs.length > 0) {
        const recentPRs = prData.recentPRs
            .filter(pr => {
                const prDate = new Date(pr.createdAt);
                const currentDate = new Date(prData.createdAt);
                const daysDiff = (currentDate.getTime() - prDate.getTime()) / (1000 * 60 * 60 * 24);
                return daysDiff <= 7; // Last 7 days
            });

        // Only flag obvious spam patterns (much higher thresholds)
        if (recentPRs.length > 50) {
            return {
                isValid: false,
                reason: 'Too many PRs in short time (potential spam)',
                score: 0
            };
        } else if (recentPRs.length > 30) {
            score -= 15; // Reduced penalty
            reasons.push('High number of PRs in recent time');
        }

        // Check for same-repo spam pattern - More lenient
        const sameRepoPRs = recentPRs.filter(
            pr => pr.repoOwner === prData.repoOwner && pr.repoName === prData.repoName
        );
        if (sameRepoPRs.length > 15) {
            score -= 10; // Reduced penalty, allow more PRs to same repo
            reasons.push('Multiple PRs to same repo in short time');
        }

        // Check for very small PRs pattern - More lenient
        const smallPRs = recentPRs.filter(
            pr => ((pr.additions || 0) + (pr.deletions || 0)) < 5
        );
        if (smallPRs.length > 20) {
            score -= 15; // Reduced penalty
            reasons.push('Many very small PRs detected');
        }
    }

    // 7. Validate repository (if repo data available)
    if (prData.repoData) {
        // Private repos don't count
        if (prData.repoData.isPrivate) {
            return {
                isValid: false,
                reason: 'PR is to a private repository',
                score: 0
            };
        }

        // Archived repos have lower weight
        if (prData.repoData.isArchived) {
            score -= 15;
            reasons.push('Repository is archived');
        }

        // Very new repos - More lenient (many legitimate projects are new)
        const repoAge = (new Date().getTime() - new Date(prData.repoData.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (repoAge < 7) {
            score -= 5; // Only penalize very new repos (< 7 days)
            reasons.push('Repository is very new (< 7 days)');
        }

        // Repos with no stars - Much more lenient (many OSS repos start with 0 stars)
        if (prData.repoData.stargazersCount === 0) {
            score -= 5; // Minimal penalty
            reasons.push('Repository has no stars');
        } else if (prData.repoData.stargazersCount < 3) {
            score -= 2; // Very small penalty
            reasons.push('Repository has very few stars');
        }

        // Forks are still valid contributions
        if (prData.repoData.isFork) {
            score -= 2; // Minimal penalty
            reasons.push('Repository is a fork');
        }
    }

    // 8. Title-based spam detection - Only flag obvious spam
    const title = prData.title.toLowerCase();
    const spamKeywords = ['spam', 'ignore this', 'delete me', 'test pr', 'temporary pr'];
    if (spamKeywords.some(keyword => title.includes(keyword))) {
        score -= 10; // Reduced penalty
        reasons.push('Title contains suspicious keywords');
    }

    // 9. Check if PR author matches user - Not critical, many valid cases
    if (prData.author && prData.userGithubUsername &&
        prData.author.toLowerCase() !== prData.userGithubUsername.toLowerCase()) {
        score -= 3; // Very small penalty (could be co-authored PRs)
        reasons.push('PR author does not match user');
    }

    // Final validation: score must be above threshold - Much more lenient
    // If PR is merged, it's likely valid (maintainer approved it)
    const MIN_SCORE = 20; // Lowered from 40 - be more inclusive
    const isValid = score >= MIN_SCORE;

    // Create detailed invalid reason
    let invalidReason = undefined;
    if (!isValid) {
        if (reasons.length > 0) {
            invalidReason = `Validation score: ${score}/100. Issues: ${reasons.join('; ')}`;
        } else {
            invalidReason = `Validation score too low: ${score}/100`;
        }
    }

    return {
        isValid,
        reason: invalidReason,
        score
    };
}

/**
 * Fetch repository data from GitHub API
 */
export async function fetchRepoData(
    owner: string,
    repo: string,
    githubToken?: string
): Promise<PRValidationData['repoData'] | null> {
    if (!githubToken) {
        return null;
    }

    try {
        const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
            headers: {
                'Authorization': `Bearer ${githubToken}`,
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'ossium-App'
            },
            next: { revalidate: 3600 } // Cache for 1 hour
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return {
            owner: data.owner?.login || owner,
            name: data.name || repo,
            isPrivate: data.private || false,
            isFork: data.fork || false,
            stargazersCount: data.stargazers_count || 0,
            forksCount: data.forks_count || 0,
            isArchived: data.archived || false,
            createdAt: data.created_at || new Date().toISOString()
        };
    } catch (error) {
        console.error(`Error fetching repo data for ${owner}/${repo}:`, error);
        return null;
    }
}