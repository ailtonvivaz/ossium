import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { issueAlert } from '@/lib/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 1. Get unread issue alerts count
    const [issueAlertsCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(issueAlert)
      .where(
        and(
          eq(issueAlert.userId, session.user.id),
          eq(issueAlert.isRead, false)
        )
      );

    const total = Number(issueAlertsCount?.count || 0);

    return NextResponse.json({ 
      total,
      issues: Number(issueAlertsCount?.count || 0),
      general: 0 // General notifications are deprecated in favor of toasts
    });
  } catch (error) {
    console.error('Error fetching unread counts:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
