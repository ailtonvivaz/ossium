import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { trackedPr } from '@/lib/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { getSession } from '@/lib/session';
import { getCache, setCache, deleteCache } from '@/lib/cache';

const CACHE_TTL = 120; // 2 minutes for PR validation data
const CACHE_KEY_PREFIX = 'prs:validation:';

// Helper to check if user is admin
function isAdmin(email: string): boolean {
    const adminEmails = process.env.ADMIN_EMAILS?.split(',').map(e => e.trim().toLowerCase()) || [];
    return adminEmails.includes(email.toLowerCase());
}

// GET - Fetch user's PRs with validation status
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const filter = searchParams.get('filter'); // 'valid', 'invalid', or 'all'
        const targetUserId = searchParams.get('userId'); // For admins to view other users' PRs

        // Determine which user's PRs to fetch
        let userId = session.user.id;

        // If admin is requesting another user's PRs
        if (targetUserId && targetUserId !== session.user.id) {
            if (!session.user.email || !isAdmin(session.user.email)) {
                return NextResponse.json({ error: 'Forbidden: Only admins can view other users\' PRs' }, { status: 403 });
            }
            userId = targetUserId;
        }

        // Generate cache key
        const cacheKey = `${CACHE_KEY_PREFIX}${userId}:${filter || 'all'}`;

        // Try cache first
        const cached = await getCache<{
            prs: Array<Record<string, unknown>>;
            total: number;
            valid: number;
            invalid: number;
        }>(cacheKey);
        if (cached) {
            const response = NextResponse.json(cached);
            response.headers.set('X-Cache', 'HIT');
            return response;
        }

        // Optimized query: Use where clause for filtering instead of filtering in memory
        type WhereClause = ReturnType<typeof eq> | ReturnType<typeof and>;
        let whereClause: WhereClause = eq(trackedPr.userId, userId);

        if (filter === 'valid') {
            whereClause = and(eq(trackedPr.userId, userId), eq(trackedPr.isValidForLeaderboard, true))!;
        } else if (filter === 'invalid') {
            whereClause = and(eq(trackedPr.userId, userId), eq(trackedPr.isValidForLeaderboard, false))!;
        }

        // Get filtered PRs with optimized query
        const filteredPRs = await db
            .select()
            .from(trackedPr)
            .where(whereClause)
            .orderBy(desc(trackedPr.createdAt));

        // Get counts efficiently (if showing all, we can calculate from the result)
        let total, valid, invalid;

        if (filter === 'all') {
            total = filteredPRs.length;
            valid = filteredPRs.filter(pr => pr.isValidForLeaderboard === true).length;
            invalid = filteredPRs.filter(pr => pr.isValidForLeaderboard === false).length;
        } else {
            // For filtered views, we need to get counts separately
            const allPRs = await db
                .select({
                    isValidForLeaderboard: trackedPr.isValidForLeaderboard
                })
                .from(trackedPr)
                .where(eq(trackedPr.userId, userId));

            total = allPRs.length;
            valid = allPRs.filter(pr => pr.isValidForLeaderboard === true).length;
            invalid = allPRs.filter(pr => pr.isValidForLeaderboard === false).length;
        }

        const result = {
            prs: filteredPRs,
            total,
            valid,
            invalid,
        };

        // Cache the result
        await setCache(cacheKey, result, CACHE_TTL);

        const response = NextResponse.json(result);
        response.headers.set('X-Cache', 'MISS');
        return response;
    } catch (error) {
        console.error('Error fetching PRs validation:', error);
        return NextResponse.json(
            { error: 'Failed to fetch PRs' },
            { status: 500 }
        );
    }
}

// PATCH - Update PR validation status (Admin only)
export async function PATCH(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session?.user?.id || !session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check if user is admin
        if (!isAdmin(session.user.email)) {
            return NextResponse.json(
                { error: 'Forbidden: Only admins can update validation status' },
                { status: 403 }
            );
        }

        const body = await req.json();
        const { prId, isValid, customReason } = body;

        if (!prId || typeof isValid !== 'boolean') {
            return NextResponse.json(
                { error: 'PR ID and validation status are required' },
                { status: 400 }
            );
        }

        // Prepare the update data
        const updateData: {
            isValidForLeaderboard: boolean;
            invalidReason: string | null;
            updatedAt: Date;
        } = {
            isValidForLeaderboard: isValid,
            invalidReason: null,
            updatedAt: new Date(),
        };

        // If marking as invalid and custom reason provided, use it
        // If marking as valid, clear the invalid reason
        if (!isValid && customReason) {
            updateData.invalidReason = `Admin override: ${customReason}`;
        } else if (!isValid) {
            updateData.invalidReason = 'Manually marked as invalid by admin';
        }

        // Update the PR validation status
        await db
            .update(trackedPr)
            .set(updateData)
            .where(eq(trackedPr.id, prId));

        // Get the updated PR to find the userId for cache invalidation
        const [updatedPR] = await db
            .select({ userId: trackedPr.userId })
            .from(trackedPr)
            .where(eq(trackedPr.id, prId))
            .limit(1);

        // Invalidate cache for this user's PRs (all filter variants)
        if (updatedPR) {
            await deleteCache(`${CACHE_KEY_PREFIX}${updatedPR.userId}:all`);
            await deleteCache(`${CACHE_KEY_PREFIX}${updatedPR.userId}:valid`);
            await deleteCache(`${CACHE_KEY_PREFIX}${updatedPR.userId}:invalid`);
        }

        return NextResponse.json({
            success: true,
            message: `PR validation status updated to ${isValid ? 'valid' : 'invalid'}`,
        });
    } catch (error) {
        console.error('Error updating PR validation:', error);
        return NextResponse.json(
            { error: 'Failed to update PR validation' },
            { status: 500 }
        );
    }
}

