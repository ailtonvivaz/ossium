import { db } from '@/lib/db';
import { adminAuditLog } from '@/lib/db/schema';
import { nanoid } from 'nanoid';
import { NextRequest } from 'next/server';

export interface RequestContext {
  ipAddress: string;
  userAgent: string;
  referer?: string;
  origin?: string;
  country?: string;
  acceptLanguage?: string;
  cfRay?: string;
  forwardedFor?: string;
  // Add any other useful headers
}

/**
 * Extract rich request context for logging (IP, device/network info, etc.)
 */
export function getRequestContext(request: NextRequest): RequestContext {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ipAddress =
    forwarded.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-vercel-forwarded-for') ||
    'unknown';

  return {
    ipAddress,
    userAgent: request.headers.get('user-agent') || 'unknown',
    referer: request.headers.get('referer') || undefined,
    origin: request.headers.get('origin') || undefined,
    country:
      request.headers.get('cf-ipcountry') ||
      request.headers.get('x-vercel-ip-country') ||
      request.headers.get('x-country-code') ||
      undefined,
    acceptLanguage: request.headers.get('accept-language') || undefined,
    cfRay: request.headers.get('cf-ray') || undefined,
    forwardedFor: forwarded || undefined,
  };
}

/**
 * Log an admin action to the audit trail for security and compliance.
 * Now includes rich context (IP, device, network, geo, etc.) inside the details JSON + legacy columns.
 */
export async function logAuditEvent({
    adminId,
    targetUserId,
    action,
    details,
    request,
}: {
    adminId: string;
    targetUserId: string;
    action: string;
    details: string;
    request: NextRequest;
}) {
    try {
        const ctx = getRequestContext(request);

        // Merge rich context into details for full visibility
        let detailsObj: Record<string, unknown> = {};
        try {
            detailsObj = JSON.parse(details);
        } catch {
            detailsObj = { raw: details };
        }

        const enrichedDetails = JSON.stringify({
            ...detailsObj,
            request: {
                ip: ctx.ipAddress,
                userAgent: ctx.userAgent,
                referer: ctx.referer,
                origin: ctx.origin,
                country: ctx.country,
                acceptLanguage: ctx.acceptLanguage,
                cfRay: ctx.cfRay,
            },
        });

        await db.insert(adminAuditLog).values({
            id: nanoid(),
            adminId,
            targetUserId,
            action,
            details: enrichedDetails,
            ipAddress: ctx.ipAddress,
            userAgent: ctx.userAgent,
            createdAt: new Date(),
        });
    } catch (error) {
        console.error('Failed to log audit event:', error);
        // Fail silently - don't block the operation if audit logging fails
    }
}
