import { NextRequest, NextResponse } from 'next/server';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from '@/lib/db';
import { forumPost, user, forumLike, forumRepost, forumDislike } from '@/lib/db/schema';
import { eq, desc, inArray, count, and } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { nanoid } from 'nanoid';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const org = searchParams.get('org');
  const offset = Math.max(0, Number(searchParams.get('offset') || 0));
  const limit = Math.min(25, Math.max(1, Number(searchParams.get('limit') || 25)));

  const session = await auth.api.getSession({ headers: request.headers });

  // Fetch a larger pool so we can run quality ranking while keeping "latest first" for recent posts
  // For pagination support (25 at a time + infinite scroll)
  const INTERNAL_POOL = 200;

  let baseQ = db
    .select({
      id: forumPost.id,
      title: forumPost.title,
      body: forumPost.body,
      orgSlug: forumPost.orgSlug,
      imageUrl: forumPost.imageUrl,
      createdAt: forumPost.createdAt,
      authorName: user.name,
      authorImage: user.image,
      authorId: forumPost.userId,
      authorGithubUsername: user.githubUsername,
      authorIsPremium: user.isPremium,
      authorPremiumExpiresAt: user.premiumExpiresAt,
    })
    .from(forumPost)
    .leftJoin(user, eq(forumPost.userId, user.id))
    .orderBy(desc(forumPost.createdAt))
    .limit(INTERNAL_POOL);

  if (org) {
    baseQ = baseQ.where(eq(forumPost.orgSlug, org)) as any;
  }

  const posts = await baseQ;

  if (posts.length === 0) {
    return NextResponse.json({ posts: [] });
  }

  const postIds = posts.map((p) => p.id);

  const [likeCounts, repostCounts, dislikeCounts] = await Promise.all([
    db
      .select({ postId: forumLike.postId, count: count() })
      .from(forumLike)
      .where(inArray(forumLike.postId, postIds))
      .groupBy(forumLike.postId),
    db
      .select({ postId: forumRepost.postId, count: count() })
      .from(forumRepost)
      .where(inArray(forumRepost.postId, postIds))
      .groupBy(forumRepost.postId),
    db
      .select({ postId: forumDislike.postId, count: count() })
      .from(forumDislike)
      .where(inArray(forumDislike.postId, postIds))
      .groupBy(forumDislike.postId),
  ]);

  const likeMap = new Map(likeCounts.map((l) => [l.postId, Number(l.count)]));
  const repostMap = new Map(repostCounts.map((r) => [r.postId, Number(r.count)]));
  const dislikeMap = new Map(dislikeCounts.map((d) => [d.postId, Number(d.count)]));

  let userLiked = new Set<string>();
  let userReposted = new Set<string>();
  let userDisliked = new Set<string>();
  if (session?.user?.id) {
    const userId = session.user.id;
    const userLikes = await db
      .select({ postId: forumLike.postId })
      .from(forumLike)
      .where(and(eq(forumLike.userId, userId), inArray(forumLike.postId, postIds)));
    userLiked = new Set(userLikes.map((l) => l.postId));

    const userReposts = await db
      .select({ postId: forumRepost.postId })
      .from(forumRepost)
      .where(and(eq(forumRepost.userId, userId), inArray(forumRepost.postId, postIds)));
    userReposted = new Set(userReposts.map((r) => r.postId));

    const userDislikes = await db
      .select({ postId: forumDislike.postId })
      .from(forumDislike)
      .where(and(eq(forumDislike.userId, userId), inArray(forumDislike.postId, postIds)));
    userDisliked = new Set(userDislikes.map((d) => d.postId));
  }

  const enriched = posts.map((p) => ({
    ...p,
    likeCount: likeMap.get(p.id) || 0,
    repostCount: repostMap.get(p.id) || 0,
    dislikeCount: dislikeMap.get(p.id) || 0,
    hasLiked: userLiked.has(p.id),
    hasReposted: userReposted.has(p.id),
    hasDisliked: userDisliked.has(p.id),
    // computed for display (blue tick etc.)
    authorIsPremium:
      !!p.authorIsPremium &&
      (!p.authorPremiumExpiresAt || new Date(p.authorPremiumExpiresAt as any) > new Date()),
  }));

  // Hybrid ranking algorithm:
  // - "Latest on top": all posts from the last ~8 hours appear first, strictly sorted by createdAt desc.
  // - "Rest at bottom according to algorithm": older posts are ranked by a quality/desirability score
  //   (engagement weighted toward reposts, + bonus for image and org mention, + mild recency decay).
  // This surfaces high-quality posts without burying brand new ones.
  const nowMs = Date.now();
  const RECENT_CUTOFF_HOURS = 8;

  const recent = enriched.filter((p) => {
    const ageH = (nowMs - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
    return ageH < RECENT_CUTOFF_HOURS;
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const older = enriched.filter((p) => {
    const ageH = (nowMs - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
    return ageH >= RECENT_CUTOFF_HOURS;
  });

  const scoredOlder = older
    .map((p) => {
      const ageH = (nowMs - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
      // mild recency for older posts so 1-day-old high-quality can still rank above 1-month old
      const recencyFactor = Math.max(0, 10 - Math.min(ageH / 24, 10));
      const engagement = (p.likeCount || 0) * 1.0 + (p.repostCount || 0) * 2.8 - (p.dislikeCount || 0) * 1.5;
      const bonus = (p.imageUrl ? 5 : 0) + (p.orgSlug ? 2 : 0);
      const score = engagement + bonus + recencyFactor * 1.5;
      return { ...p, _score: score };
    })
    .sort((a, b) => b._score - a._score);

  const final = [
    ...recent,
    ...scoredOlder.map((p) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { _score, ...rest } = p;
      return rest;
    }),
  ];

  const paginated = final.slice(offset, offset + limit);

  return NextResponse.json({ posts: paginated });
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Login required to post' }, { status: 401 });
  }

  const body = await request.json();
  const { title, body: postBody, orgSlug, imageUrl } = body;

  const MAX_BODY = 1100;
  const MAX_TITLE = 160;

  const trimmedTitle = (title || '').trim();
  const trimmedBody = (postBody || '').trim();

  if (!trimmedTitle || !trimmedBody || trimmedTitle.length < 3 || trimmedBody.length < 10) {
    return NextResponse.json({ error: 'Title (min 3) and caption (min 10) required' }, { status: 400 });
  }
  if (trimmedTitle.length > MAX_TITLE) {
    return NextResponse.json({ error: `Title max ${MAX_TITLE} characters` }, { status: 400 });
  }
  if (trimmedBody.length > MAX_BODY) {
    return NextResponse.json({ error: `Caption too long. Max ${MAX_BODY} characters for posts.` }, { status: 400 });
  }

  const id = nanoid(12);
  const now = new Date();

  const [inserted] = await db.insert(forumPost).values({
    id,
    userId: session.user.id,
    title: trimmedTitle.slice(0, MAX_TITLE),
    body: trimmedBody.slice(0, MAX_BODY),
    orgSlug: orgSlug || null,
    imageUrl: imageUrl || null,
    createdAt: now as any,
    updatedAt: now as any,
  }).returning();

  return NextResponse.json({ post: inserted });
}
