import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import cloudinary, { getCloudinaryPublicId } from '@/lib/cloudinary';
import { deleteCache } from '@/lib/cache';

export async function POST(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get('banner') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            return NextResponse.json(
                { error: 'Invalid file type. Only JPG, PNG, GIF, and WebP are allowed' },
                { status: 400 }
            );
        }

        // Validate file size (max 10MB for banners)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            return NextResponse.json(
                { error: 'File size too large. Maximum size is 10MB' },
                { status: 400 }
            );
        }

        if (!process.env.CLOUDINARY_CLOUD_NAME) {
            return NextResponse.json({ error: 'Cloudinary not configured for image uploads.' }, { status: 500 });
        }

        // Get current banner for cleanup
        const [currentUser] = await db
            .select({ bannerUrl: user.bannerUrl })
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        const oldBannerUrl = currentUser?.bannerUrl;

        // Upload to Cloudinary
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        const dataUri = `data:${file.type};base64,${base64}`;

        const uploadResult = await cloudinary.uploader.upload(dataUri, {
            folder: 'user-banners',
            public_id: `banner-${session.user.id}-${Date.now()}`,
            resource_type: 'image',
            transformation: [
                // Match desktop banner crop aspect 844x142 = 422:71 ≈5.94:1
                { width: 1200, height: 202, crop: 'limit' },
                { quality: 'auto' },
            ],
        });

        const newBannerUrl = uploadResult.secure_url;

        // Cleanup old Cloudinary banner if exists
        if (oldBannerUrl) {
            const oldPublicId = getCloudinaryPublicId(oldBannerUrl);
            if (oldPublicId) {
                try {
                    await cloudinary.uploader.destroy(oldPublicId, { resource_type: 'image' });
                } catch (e) {
                    console.error('Failed to delete old banner from Cloudinary:', e);
                }
            }
        }

        // Update user banner in database
        await db.update(user).set({
            bannerUrl: newBannerUrl,
            updatedAt: new Date()
        }).where(eq(user.id, session.user.id));

        // Invalidate profile cache so /home/settings and other pages immediately see the new banner
        try {
            await deleteCache(`user:profile:${session.user.id}`);
        } catch {
            console.warn('Failed to invalidate profile cache after banner upload');
        }

        return NextResponse.json({
            success: true,
            bannerUrl: newBannerUrl,
            message: 'Banner uploaded successfully'
        });

    } catch (error) {
        console.error('Error uploading banner (Cloudinary):', error);
        return NextResponse.json(
            { error: 'Failed to upload banner' },
            { status: 500 }
        );
    }
}

// DELETE endpoint to remove banner
export async function DELETE(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get current to cleanup from Cloudinary
        const [currentUser] = await db
            .select({ bannerUrl: user.bannerUrl })
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        const currentBannerUrl = currentUser?.bannerUrl;

        if (currentBannerUrl) {
            const publicId = getCloudinaryPublicId(currentBannerUrl);
            if (publicId) {
                try {
                    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
                } catch (e) {
                    console.error('Failed to delete banner from Cloudinary:', e);
                }
            }
        }

        // Remove banner from database
        await db.update(user).set({
            bannerUrl: null,
            updatedAt: new Date()
        }).where(eq(user.id, session.user.id));

        // Invalidate profile cache
        try {
            await deleteCache(`user:profile:${session.user.id}`);
        } catch {
            console.warn('Failed to invalidate profile cache after banner delete');
        }

        return NextResponse.json({
            success: true,
            message: 'Banner removed successfully'
        });

    } catch (error) {
        console.error('Error removing banner:', error);
        return NextResponse.json(
            { error: 'Failed to remove banner' },
            { status: 500 }
        );
    }
}
