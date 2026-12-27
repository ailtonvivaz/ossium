import { NextRequest, NextResponse } from 'next/server';

/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from '@/lib/db';
import { forumLike, forumPost } from '@/lib/db/schema';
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

  // check if already liked
  const [existing] = await db
    .select()
    .from(forumLike)
    .where(and(eq(forumLike.postId, postId), eq(forumLike.userId, userId)))
    .limit(1);

  if (existing) {
    // unlike
    await db.delete(forumLike).where(eq(forumLike.id, existing.id));
    return NextResponse.json({ liked: false });
  } else {
    // like
    const id = nanoid(12);
    await db.insert(forumLike).values({
      id,
      postId,
      userId,
      createdAt: new Date() as any,
    });
    return NextResponse.json({ liked: true });
  }
}
