import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, userStats } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { usernameParamSchema } from './validation';
import { getCache, setCache } from '@/lib/cache';
import { logger } from '@/lib/logger';

const CACHE_TTL = 120; // 2 minutes
const CACHE_KEY_PREFIX = 'profile:';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ username: string }> }
) {
    try {
        const rawParams = await params;
        const parseResult = usernameParamSchema.safeParse(rawParams);
        if (!parseResult.success) {
            return NextResponse.json({ error: 'Invalid username parameter', details: parseResult.error.flatten() }, { status: 400 });
        }
        const { username } = parseResult.data;
        
        const cacheKey = `${CACHE_KEY_PREFIX}${username.toLowerCase()}`;
        
        // Try Redis cache first
        const cached = await getCache<{
            user: {
                id: string;
                name: string;
                githubUsername: string;
                avatarUrl: string | null;
                image: string | null;
                bio: string | null;
                website: string | null;
                location: string | null;
                twitterHandle: string | null;
                bannerUrl: string | null;
                isPremium: boolean;
                statusTag: string | null;
                createdAt: string;
            };
            stats: {
                totalPRs: number;
                mergedPRs: number;
                openPRs: number;
                closedPRs: number;
                totalIssues: number;
                closedIssues: number;
                openIssues: number;
                totalAdditions: number;
                totalDeletions: number;
                totalCommits: number;
                contributionScore: number;
                lastSyncedAt: string;
            } | null;
        }>(cacheKey);

        if (cached) {
            const response = NextResponse.json(cached);
            response.headers.set('X-Cache', 'HIT');
            response.headers.set('Cache-Control', `public, s-maxage=${CACHE_TTL}, stale-while-revalidate=${CACHE_TTL * 2}`);
            return response;
        }

        // Parallel queries for better performance
        const [userData, statsData] = await Promise.all([
            db
                .select({
                    id: user.id,
                    name: user.name,
                    githubUsername: user.githubUsername,
                    image: user.image,
                    bio: user.bio,
                    website: user.website,
                    location: user.location,
                    twitterHandle: user.twitterHandle,
                    bannerUrl: user.bannerUrl,
                    isPremium: user.isPremium,
                    statusTag: user.statusTag,
                    createdAt: user.createdAt
                })
                .from(user)
                .where(eq(user.githubUsername, username))
                .limit(1),
            db
                .select({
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
                .where(eq(user.githubUsername, username))
                .limit(1)
        ]);

        if (!userData[0]) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const avatarUrl = userData[0].image || (userData[0].githubUsername 
            ? `https://github.com/${userData[0].githubUsername}.png?size=200` 
            : null);

        const result = {
            user: {
                ...userData[0],
                avatarUrl,
                isPremium: userData[0].isPremium ?? false,
                createdAt: userData[0].createdAt?.toISOString() ?? new Date().toISOString()
            },
            stats: statsData[0] ? {
                ...statsData[0],
                lastSyncedAt: statsData[0].lastSyncedAt?.toISOString() ?? new Date().toISOString()
            } : null
        };

        // Cache the result
        await setCache(cacheKey, result, CACHE_TTL);

        const response = NextResponse.json(result);
        response.headers.set('X-Cache', 'MISS');
        response.headers.set('Cache-Control', `public, s-maxage=${CACHE_TTL}, stale-while-revalidate=${CACHE_TTL * 2}`);

        return response;
    } catch (error) {
        logger.error('Failed to fetch user profile', { error: String(error) });
        return NextResponse.json(
            { error: 'Failed to fetch user profile' },
            { status: 500 }
        );
    }
}