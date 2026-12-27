import { NextRequest, NextResponse } from 'next/server';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from '@/lib/db';
import { forumDislike, forumPost } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { nanoid } from 'nanoid';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: 'Login required' }, { status: 401 });
  }

  const { id: postId } = await params;

  // check post exists
  const [post] = await db.select().from(forumPost).where(eq(forumPost.id, postId)).limit(1);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  const userId = session.user.id;

  // check if already disliked
  const [existing] = await db
    .select()
    .from(forumDislike)
    .where(and(eq(forumDislike.postId, postId), eq(forumDislike.userId, userId)))
    .limit(1);

  if (existing) {
    // undislike
    await db.delete(forumDislike).where(eq(forumDislike.id, existing.id));
    return NextResponse.json({ disliked: false });
  } else {
    // dislike
    const id = nanoid(12);
    await db.insert(forumDislike).values({
      id,
      postId,
      userId,
      createdAt: new Date() as any,
    });
    return NextResponse.json({ disliked: true });
  }
}
