import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { schema } from "@/lib/db/schema";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, and, isNull } from "drizzle-orm";
import { getClientInfoWithLocation } from "@/lib/client-info";

const lastActiveCache = new Map<string, number>();
const MAX_CACHE = 1000;
function cachePing(id: string, now: number) {
  lastActiveCache.set(id, now);
  if (lastActiveCache.size > MAX_CACHE) {
    const oldest = lastActiveCache.keys().next().value;
    if (oldest !== undefined) lastActiveCache.delete(oldest);
  }
}

function getClientInfo(h: Awaited<ReturnType<typeof headers>>) {
  return getClientInfoWithLocation(h);
}

/**
 * Returns the current session (calls Better Auth internally), or null.
 *
 * Side effects when captureMetadata is true (default):
 *  - First call per session: captures IP, device label, location from request
 *    headers and stores on the session row (fallback for rows created before
 *    the login-alert hook in lib/auth.ts persisted this metadata).
 *  - Updates lastActiveAt (throttled to once per 5 minutes per instance).
 *
 * Note: the "new login detected" email is sent by the better-auth
 * `session.create.after` hook in lib/auth.ts — not from this function.
 *
 * Sessions that have been revoked are treated as null.
 */
export async function getSession(opts?: { captureMetadata?: boolean }) {
  const capture = opts?.captureMetadata !== false;
  try {
    const h = await headers();
    const result = await auth.api.getSession({ headers: h });
    if (!result) return null;

    const row = await db.query.session.findFirst({
      where: (s, { eq }) => eq(s.id, result.session.id),
    });
    if (!row) return null;
    if (row.revokedAt) {
      await db
        .update(schema.session)
        .set({ expiresAt: new Date() })
        .where(eq(schema.session.id, result.session.id));
      return null;
    }

    if (capture && (!row.ipAddress || !row.deviceLabel || !row.location)) {
      const info = await getClientInfo(h);

      if (!row.ipAddress) {
        await db
          .update(schema.session)
          .set({
            ipAddress: info.ip,
            userAgent: info.ua,
            deviceLabel: info.deviceLabel,
            location: info.location,
            lastActiveAt: new Date(),
          })
          .where(
            and(
              eq(schema.session.id, result.session.id),
              isNull(schema.session.ipAddress),
            ),
          );
      } else if (!row.deviceLabel && info.deviceLabel) {
        await db
          .update(schema.session)
          .set({ userAgent: info.ua, deviceLabel: info.deviceLabel })
          .where(
            and(
              eq(schema.session.id, result.session.id),
              isNull(schema.session.deviceLabel),
            ),
          );
      } else if (!row.location && info.location) {
        await db
          .update(schema.session)
          .set({ location: info.location })
          .where(
            and(
              eq(schema.session.id, result.session.id),
              isNull(schema.session.location),
            ),
          );
      }
    }

    if (capture) {
      const now = Date.now();
      const lastPing = lastActiveCache.get(result.session.id) ?? 0;
      if (now - lastPing > 300_000) {
        cachePing(result.session.id, now);
        await db
          .update(schema.session)
          .set({ lastActiveAt: new Date() })
          .where(eq(schema.session.id, result.session.id));
      }
    }

    return result;
  } catch (error) {
    console.error("Session error:", error);
    return null;
  }
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    redirect("/auth");
  }
  return session;
}

export async function requireGuest() {
  const session = await getSession({ captureMetadata: false });
  if (session) {
    redirect("/home");
  }
}
