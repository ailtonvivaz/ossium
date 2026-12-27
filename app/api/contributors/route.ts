import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { userStats, user } from '@/lib/db/schema';
import { eq, desc, ilike, sql, and, or } from 'drizzle-orm';
import { sanitizeInput } from '@/lib/security';
import { getCache, setCache } from '@/lib/cache';
import { logger } from '@/lib/logger';

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;
const CACHE_TTL = 300; // 5 minutes for better cache hit rate
const CACHE_KEY_PREFIX = 'contributors:';

interface ContributorRow {
    userId: string;
    githubUsername: string | null;
    name: string;
    image: string | null;
    bannerUrl: string | null;
    isPremium: boolean;
    statusTag: string | null;
    mergedPRs: number;
    openPRs: number;
    closedPRs: number;
    totalAdditions: number | null;
    totalDeletions: number | null;
    openIssues: number;
    closedIssues: number;
    contributionScore: number;
    lastSyncedAt: string | null;
    avatarUrl: string | null;
    githubAvatarUrl: string | null;
}

interface ApiResponse {
    contributors: ContributorRow[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
    totalPages: number;
}

function validatePagination(page: string | null, limit: string | null) {
    const p = Math.max(1, parseInt(page || '1', 10));
    const l = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(limit || String(DEFAULT_PAGE_SIZE), 10)));
    return { page: p, limit: l };
}

function generateCacheKey(page: number, limit: number, search: string): string {
    return `${CACHE_KEY_PREFIX}${page}:${limit}:${search}`;
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const rawPage = searchParams.get('page');
        const rawLimit = searchParams.get('limit');
        const rawSearch = searchParams.get('search') || '';

        const { page, limit } = validatePagination(rawPage, rawLimit);
        const search = sanitizeInput(rawSearch);

        const cacheKey = generateCacheKey(page, limit, search);

        // Cache only first page with no search
        if (page === 1 && !search) {
            const cached = await getCache<ApiResponse>(cacheKey);
            if (cached) {
                const response = NextResponse.json(cached);
                response.headers.set('X-Cache', 'HIT');
                response.headers.set('Cache-Control', `public, s-maxage=${CACHE_TTL}, stale-while-revalidate=${CACHE_TTL * 2}`);
                return response;
            }
        }

        const whereClause = search
            ? and(
                or(
                    ilike(userStats.githubUsername, `%${search}%`),
                    ilike(user.name, `%${search}%`)
                )
            )
            : undefined;

        const offset = (page - 1) * limit;

        const contributors = await db
            .select({
                userId: userStats.userId,
                githubUsername: userStats.githubUsername,
                name: user.name,
                image: user.image,
                bannerUrl: user.bannerUrl,
                isPremium: user.isPremium,
                statusTag: user.statusTag,
                totalPRs: userStats.totalPRs,
                mergedPRs: userStats.mergedPRs,
                openPRs: userStats.openPRs,
                closedPRs: userStats.closedPRs,
                totalIssues: userStats.totalIssues,
                closedIssues: userStats.closedIssues,
                openIssues: userStats.openIssues,
                totalAdditions: userStats.totalAdditions,
                totalDeletions: userStats.totalDeletions,
                totalCommits: userStats.totalCommits,
                contributionScore: userStats.contributionScore,
                lastSyncedAt: userStats.lastSyncedAt
            })
            .from(userStats)
            .innerJoin(user, eq(userStats.userId, user.id))
            .where(whereClause)
            .orderBy(desc(userStats.contributionScore))
            .limit(limit)
            .offset(offset);

        const contributorsWithAvatar: ContributorRow[] = contributors.map(contributor => ({
            ...contributor,
            isPremium: contributor.isPremium ?? false,
            lastSyncedAt: contributor.lastSyncedAt ? contributor.lastSyncedAt.toISOString() : null,
            avatarUrl: contributor.image || (contributor.githubUsername
                ? `https://github.com/${contributor.githubUsername}.png?size=200`
                : null),
            githubAvatarUrl: contributor.githubUsername
                ? `https://github.com/${contributor.githubUsername}.png?size=200`
                : null
        }));

        const [countResult] = await db
            .select({ count: sql<number>`count(*)` })
            .from(userStats)
            .innerJoin(user, eq(userStats.userId, user.id))
            .where(whereClause);

        const total = Number(countResult?.count) || 0;
        const totalPages = Math.ceil(total / limit);

        const response: ApiResponse = {
            contributors: contributorsWithAvatar,
            total,
            page,
            limit,
            hasMore: page < totalPages,
            totalPages
        };

        if (page === 1 && !search) {
            await setCache(cacheKey, response, CACHE_TTL);
        }

        const nextResponse = NextResponse.json(response);
        nextResponse.headers.set('X-Cache', 'MISS');
        nextResponse.headers.set('Cache-Control', `public, s-maxage=${CACHE_TTL}, stale-while-revalidate=${CACHE_TTL * 2}`);

        return nextResponse;
    } catch (error) {
        logger.error('Failed to fetch contributors', { error: String(error) });
        return NextResponse.json({ error: 'Failed to fetch contributors' }, { status: 500 });
    }
}