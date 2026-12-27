import { Metadata } from 'next';
import ProfileClient from './ProfileClient';
import { db } from '@/lib/db';
import { user, userStats } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { APP_URL } from '@/lib/constants';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ username: string }>;
}): Promise<Metadata> {
    const resolvedParams = await params;
    const username = resolvedParams.username;

    let userData;
    try {
        const response = await fetch(`${APP_URL}/api/profile/${username}/meta`, {
            next: { revalidate: 3600 }
        });
        if (response.ok) {
            userData = await response.json();
        }
    } catch (error) {
        console.error('Error fetching user data for metadata:', error);
    }

    const base = userData?.user?.name
        ? `${userData.user.name} (@${username})`
        : `@${username}`;

    const title = `${base} | Open Source Contributor | Ossium`;

    const description = userData?.user?.bio
        || `View ${username}'s open source contribution profile on Ossium — PRs, issues, commits, and contribution score.`;

    const ogImageUrl = `${APP_URL}/api/og/profile?username=${username}`;

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            url: `${APP_URL}/u/${username}`,
            siteName: 'Ossium',
            images: [
                {
                    url: ogImageUrl,
                    width: 1200,
                    height: 630,
                    alt: `${username}'s profile on Ossium`,
                }
            ],
            locale: 'en_US',
            type: 'profile',
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [ogImageUrl],
            creator: userData?.user?.twitterHandle ? `@${userData.user.twitterHandle}` : '@ossium',
        },
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                'max-video-preview': -1,
                'max-image-preview': 'large',
                'max-snippet': -1,
            },
        },
        alternates: {
            canonical: `${APP_URL}/u/${username}`,
        },
    };
}

async function getProfileData(username: string) {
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
        return null;
    }

    const avatarUrl = userData[0].image || (userData[0].githubUsername 
        ? `https://github.com/${userData[0].githubUsername}.png?size=200` 
        : null);

    return {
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
}

export default async function ProfilePage({
    params,
}: {
    params: Promise<{ username: string }>;
}) {
    const resolvedParams = await params;
    const initialData = await getProfileData(resolvedParams.username);
    
    return <ProfileClient username={resolvedParams.username} initialData={initialData} />;
}