import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { forumPost } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import cloudinary, { getCloudinaryPublicId } from '@/lib/cloudinary';

function isAdmin(email?: string | null): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  return adminEmails.includes(email.toLowerCase());
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { id: postId } = await params;
  if (!postId) {
    return NextResponse.json({ error: 'Post id required' }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(forumPost)
    .where(eq(forumPost.id, postId))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  // Delete image from Cloudinary if present (proper cleanup, no orphan images in storage)
  if (existing.imageUrl) {
    const publicId = getCloudinaryPublicId(existing.imageUrl);
    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
      } catch (cloudErr) {
        // Log but don't fail the post deletion — image may already be gone or non-Cloudinary legacy
        console.error('Cloudinary image delete failed for post', postId, cloudErr);
      }
    }
  }

  await db.delete(forumPost).where(eq(forumPost.id, postId));

  return NextResponse.json({ success: true, deletedId: postId });
}
