import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { eq, and, ne } from "drizzle-orm";
import { isPrivateIp } from "@/lib/client-info";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db.query.session.findMany({
    where: (s, { and, eq, isNull }) =>
      and(eq(s.userId, session.user.id), isNull(s.revokedAt)),
    columns: {
      id: true,
      createdAt: true,
      ipAddress: true,
      deviceLabel: true,
      location: true,
      lastActiveAt: true,
    },
    orderBy: (s, { desc }) => desc(s.createdAt),
  });

  const sessions = rows.map((r) => ({
    ...r,
    ipAddress: r.ipAddress && !isPrivateIp(r.ipAddress) ? r.ipAddress : null,
  }));

  return NextResponse.json({
    current: session.session.id,
    sessions,
  });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { sessionId, allOther } = body as { sessionId?: string; allOther?: boolean };

  if (allOther) {
    await db
      .update(schema.session)
      .set({ revokedAt: new Date(), expiresAt: new Date() })
      .where(
        and(
          eq(schema.session.userId, session.user.id),
          ne(schema.session.id, session.session.id),
        ),
      );
    return NextResponse.json({ success: true, revoked: "all_other" });
  }

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  if (sessionId === session.session.id) {
    return NextResponse.json({ error: "Cannot revoke current session" }, { status: 400 });
  }

  await db
    .update(schema.session)
    .set({ revokedAt: new Date(), expiresAt: new Date() })
    .where(
      and(
        eq(schema.session.id, sessionId),
        eq(schema.session.userId, session.user.id),
      ),
    );

  return NextResponse.json({ success: true });
}
