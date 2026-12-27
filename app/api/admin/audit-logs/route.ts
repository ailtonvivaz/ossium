import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { user, adminAuditLog } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { getSession } from '@/lib/session';

// GET endpoint to retrieve audit logs (admin only)
export async function GET(request: NextRequest) {
  try {
    // Verify admin authentication
    const session = await getSession();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify admin privileges from environment
    const adminEmails = process.env.ADMIN_EMAILS?.split(',').map(e => e.trim().toLowerCase()) || [];
    if (!adminEmails.includes(session.user.email.toLowerCase())) {
      return NextResponse.json(
        { error: 'Forbidden - Admin privileges required' },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100); // Max 100
    const targetUserId = searchParams.get('targetUserId');

    // Build query
    let logs;
    
    if (targetUserId) {
      logs = await db
        .select()
        .from(adminAuditLog)
        .where(eq(adminAuditLog.targetUserId, targetUserId))
        .orderBy(desc(adminAuditLog.createdAt))
        .limit(limit);
    } else {
      logs = await db
        .select()
        .from(adminAuditLog)
        .orderBy(desc(adminAuditLog.createdAt))
        .limit(limit);
    }

    // Get admin and target user names for each log
    const enrichedLogs = await Promise.all(
      logs.map(async (log) => {
        const [[admin], [target]] = await Promise.all([
          db
            .select({ name: user.name, email: user.email })
            .from(user)
            .where(eq(user.id, log.adminId))
            .limit(1),
          db
            .select({ name: user.name, email: user.email })
            .from(user)
            .where(eq(user.id, log.targetUserId))
            .limit(1),
        ]);

        return {
          ...log,
          adminName: admin?.name || 'Unknown',
          adminEmail: admin?.email || 'Unknown',
          targetName: target?.name || 'Unknown',
          targetEmail: target?.email || 'Unknown',
        };
      })
    );

    return NextResponse.json({
      success: true,
      logs: enrichedLogs,
      count: enrichedLogs.length,
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
