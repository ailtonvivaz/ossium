import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, userStats } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { usernameParamSchema } from '../validation'; // adjust path if needed

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ username: string }> }
) {
    try {
        const rawParams = await params;
        const parseResult = usernameParamSchema.safeParse(rawParams);
        if (!parseResult.success) {
            return NextResponse.json({ error: 'Invalid username' }, { status: 400 });
        }
        const { username } = parseResult.data;

        const [row] = await db
            .select({
                id: user.id,
                name: user.name,
                githubUsername: user.githubUsername,
                image: user.image,
                bio: user.bio,
                twitterHandle: user.twitterHandle,
                isPremium: user.isPremium,
                statusTag: user.statusTag,
                createdAt: user.createdAt,
                totalPRs: userStats.totalPRs,
                totalIssues: userStats.totalIssues,
                contributionScore: userStats.contributionScore,
            })
            .from(user)
            .leftJoin(userStats, eq(userStats.userId, user.id))
            .where(sql`lower(${user.githubUsername}) = ${username.toLowerCase()}`)
            .limit(1);

        if (!row) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Provide sensible defaults for stats if null
        const stats = {
            totalPRs: row.totalPRs ?? 0,
            totalIssues: row.totalIssues ?? 0,
            contributionScore: row.contributionScore ?? 0,
        };

        return NextResponse.json(
            {
                user: {
                    name: row.name || username,
                    githubUsername: username,
                    bio: row.bio || 'Open Source Contributor',
                    image: row.image,
                    twitterHandle: row.twitterHandle,
                    isPremium: row.isPremium || false,
                },
                stats,
            },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300',
                },
            }
        );
    } catch (error) {
        console.error('Error fetching meta profile:', error);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}