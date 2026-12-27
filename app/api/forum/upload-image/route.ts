import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import cloudinary from '@/lib/cloudinary';
import { nanoid } from 'nanoid';

/**
 * Forum image upload using Cloudinary (replaces base64 data URLs stored in Postgres).
 * Images are uploaded to Cloudinary under 'forum-images/' folder with optimization.
 * Returns a secure https URL that is stored in forum_post.imageUrl.
 *
 * Proper implementation:
 * - Server-side upload with transformations (limit size, auto format/quality)
 * - Unique public_id per image
 * - Size/type validation kept
 * - Old data: URLs are stored, rendering still supports data: for backward compat
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) {
      return NextResponse.json({ error: 'Login required' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only JPG, PNG, GIF, and WebP are allowed' },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB - Cloudinary free tier friendly)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File size too large. Maximum size is 5MB' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const dataUri = `data:${file.type};base64,${base64}`;

    // Upload to Cloudinary
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return NextResponse.json({ error: 'Cloudinary not configured. Set CLOUDINARY_* env vars.' }, { status: 500 });
    }

    const uploadResult = await cloudinary.uploader.upload(dataUri, {
      folder: 'forum-images',
      public_id: `forum-${nanoid(12)}`,
      resource_type: 'image',
      // Optimizations: limit dimensions, auto quality (q_auto). No format auto as requested.
      transformation: [
        { width: 1200, height: 1200, crop: 'limit' },
        { quality: 'auto' },
      ],
    });

    return NextResponse.json({
      success: true,
      imageUrl: uploadResult.secure_url,
    });
  } catch (error) {
    console.error('Forum image upload error (Cloudinary):', error);
    return NextResponse.json({ error: 'Failed to upload image to Cloudinary' }, { status: 500 });
  }
}
