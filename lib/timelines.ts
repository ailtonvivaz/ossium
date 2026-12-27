/**
 * Custom issue timelines — limits, types, and serialization helpers.
 * Free: 1 timeline · Premium: 5 · Max 7 repos per timeline (repos, not orgs).
 */

import { parseOwnerRepo, parseRepoFullName } from "@/lib/github/repo-name";

export const TIMELINE_LIMITS = {
  free: {
    maxTimelines: 5,
    maxReposPerTimeline: 7,
  },
  premium: {
    maxTimelines: 5,
    maxReposPerTimeline: 7,
  },
} as const;

export const TIMELINE_NAME_MAX = 60;
export const TIMELINE_DESC_MAX = 200;

/**
 * Free vs premium timeline caps from session `isPremium` flag
 * (same pattern as bot UI: `user?.isPremium ?? false`).
 */
export function getTimelineLimits(isPremium: boolean) {
  return TIMELINE_LIMITS.free;
}

export type TimelineRepoDTO = {
  id: string;
  repoFullName: string;
  repoOwner: string;
  repoName: string;
  description: string | null;
  language: string | null;
  stargazersCount: number | null;
  logoUrl: string | null;
  htmlUrl: string | null;
  sortOrder: number;
  createdAt: string;
};

export type TimelineDTO = {
  id: string;
  name: string;
  description: string | null;
  repoCount: number;
  repos?: TimelineRepoDTO[];
  createdAt: string;
  updatedAt: string;
};

export function clipStr(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  return t.slice(0, max);
}

export function clipStars(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.max(0, Math.floor(v));
}

export function normalizeTimelineName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const t = raw.trim().replace(/\s+/g, " ");
  if (!t || t.length > TIMELINE_NAME_MAX) return null;
  return t;
}

export function repoMetaFromBody(
  item: Record<string, unknown>,
  key: string,
) {
  const parts = parseOwnerRepo(key);
  return {
    description: clipStr(item.description, 500),
    language: clipStr(item.language, 80),
    stargazersCount: clipStars(item.stargazersCount),
    logoUrl:
      clipStr(item.logoUrl, 500) ||
      (parts ? `https://github.com/${parts.owner}.png` : null),
    htmlUrl: clipStr(item.htmlUrl, 500) || `https://github.com/${key}`,
  };
}

/** Parse a single owner/repo input from body fields. */
export function parseRepoInput(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  return parseRepoFullName(raw);
}

export function toIso(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  if (d instanceof Date) return d.toISOString();
  return String(d);
}
