import { NextResponse } from "next/server";
import {
  buildOpenIdConfiguration,
  DISCOVERY_CACHE,
} from "@/lib/oauth-discovery";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * OpenID Connect Discovery 1.0
 * GET /.well-known/openid-configuration
 * @see https://openid.net/specs/openid-connect-discovery-1_0.html
 */
export async function GET() {
  const body = JSON.stringify(buildOpenIdConfiguration(), null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": DISCOVERY_CACHE,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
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
