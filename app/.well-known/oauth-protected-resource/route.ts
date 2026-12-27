import { NextResponse } from "next/server";
import {
  buildProtectedResourceMetadata,
  DISCOVERY_CACHE,
} from "@/lib/oauth-discovery";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * OAuth 2.0 Protected Resource Metadata (RFC 9728)
 * GET /.well-known/oauth-protected-resource
 *
 * @see https://www.rfc-editor.org/rfc/rfc9728
 * @see https://isitagentready.com/.well-known/agent-skills/oauth-protected-resource/SKILL.md
 */
export async function GET() {
  const body = JSON.stringify(buildProtectedResourceMetadata(), null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": DISCOVERY_CACHE,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      Link: '</.well-known/oauth-authorization-server>; rel="oauth-authorization-server", </.well-known/openid-configuration>; rel="http://openid.net/specs/connect/1.0/issuer"',
    },
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": DISCOVERY_CACHE,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Max-Age": "86400",
    },
  });
}
