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
        const file = formData.get('avatar') as File;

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

        // Validate file size (max 5MB for better UX)
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            return NextResponse.json(
                { error: 'File size too large. Maximum size is 5MB' },
                { status: 400 }
            );
        }

        if (!process.env.CLOUDINARY_CLOUD_NAME) {
            return NextResponse.json({ error: 'Cloudinary not configured for image uploads.' }, { status: 500 });
        }

        // Get current avatar for cleanup
        const [currentUser] = await db
            .select({ image: user.image })
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        const oldImageUrl = currentUser?.image;

        // Upload to Cloudinary
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        const dataUri = `data:${file.type};base64,${base64}`;

        const uploadResult = await cloudinary.uploader.upload(dataUri, {
            folder: 'user-avatars',
            public_id: `avatar-${session.user.id}-${Date.now()}`,
            resource_type: 'image',
            transformation: [
                { width: 400, height: 400, crop: 'fill', gravity: 'face' },
                { quality: 'auto' },
            ],
        });

        const newAvatarUrl = uploadResult.secure_url;

        // Cleanup old Cloudinary avatar if exists
        if (oldImageUrl) {
            const oldPublicId = getCloudinaryPublicId(oldImageUrl);
            if (oldPublicId) {
                try {
                    await cloudinary.uploader.destroy(oldPublicId, { resource_type: 'image' });
                } catch (e) {
                    console.error('Failed to delete old avatar from Cloudinary:', e);
                }
            }
        }

        // Update user avatar in database (using image field)
        await db.update(user).set({ 
            image: newAvatarUrl,
            updatedAt: new Date()
        }).where(eq(user.id, session.user.id));

        // Invalidate profile cache so /home/settings and other pages immediately see the new PFP
        try {
            await deleteCache(`user:profile:${session.user.id}`);
        } catch {
            console.warn('Failed to invalidate profile cache after avatar upload');
        }

        return NextResponse.json({
            success: true,
            image: newAvatarUrl,
            message: 'Avatar uploaded successfully'
        });

    } catch (error) {
        console.error('Error uploading avatar (Cloudinary):', error);
        return NextResponse.json(
            { error: 'Failed to upload avatar' },
            { status: 500 }
        );
    }
}

// DELETE endpoint to remove avatar
export async function DELETE(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: request.headers });

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get current to cleanup from Cloudinary
        const [currentUser] = await db
            .select({ image: user.image })
            .from(user)
            .where(eq(user.id, session.user.id))
            .limit(1);

        const currentImageUrl = currentUser?.image;

        if (currentImageUrl) {
            const publicId = getCloudinaryPublicId(currentImageUrl);
            if (publicId) {
                try {
                    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
                } catch (e) {
                    console.error('Failed to delete avatar from Cloudinary:', e);
                }
            }
        }

        // Remove avatar from database (using image field)
        await db.update(user).set({ 
            image: null,
            updatedAt: new Date()
        }).where(eq(user.id, session.user.id));

        // Invalidate profile cache
        try {
            await deleteCache(`user:profile:${session.user.id}`);
        } catch {
            console.warn('Failed to invalidate profile cache after avatar delete');
        }

        return NextResponse.json({
            success: true,
            message: 'Avatar removed successfully'
        });

    } catch (error) {
        console.error('Error removing avatar:', error);
        return NextResponse.json(
            { error: 'Failed to remove avatar' },
            { status: 500 }
        );
    }
}
