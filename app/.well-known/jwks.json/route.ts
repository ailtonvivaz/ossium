import { NextResponse } from "next/server";
import { DISCOVERY_CACHE, OSSIUM_JWKS } from "@/lib/oauth-discovery";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * JSON Web Key Set referenced by jwks_uri in OAuth/OIDC discovery.
 * GET /.well-known/jwks.json
 */
export async function GET() {
  const body = JSON.stringify(OSSIUM_JWKS, null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/jwk-set+json; charset=utf-8",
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
      "Content-Type": "application/jwk-set+json; charset=utf-8",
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
