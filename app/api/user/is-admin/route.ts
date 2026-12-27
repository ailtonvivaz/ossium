import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET() {
    const session = await getSession();
    
    if (!session?.user?.email) {
        return NextResponse.json({ isAdmin: false });
    }

    const adminEmails = process.env.ADMIN_EMAILS?.split(',').map(e => e.trim().toLowerCase()) || [];
    const isAdmin = adminEmails.includes(session.user.email.toLowerCase());

    return NextResponse.json({ isAdmin });
}
