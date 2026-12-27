import { NextResponse } from "next/server";
import { buildOpenApiDocument } from "@/lib/api-catalog";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

const CONTENT_TYPE = "application/vnd.oai.openapi+json; charset=utf-8";
const CACHE = "public, max-age=3600, stale-while-revalidate=86400";

/**
 * Machine-readable OpenAPI 3.1 description of public APIs.
 * Referenced from /.well-known/api-catalog as rel=service-desc.
 */
export async function GET() {
  const body = JSON.stringify(buildOpenApiDocument(), null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": CONTENT_TYPE,
      "Cache-Control": CACHE,
      "Access-Control-Allow-Origin": "*",
      Link: '</.well-known/api-catalog>; rel="api-catalog"',
    },
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": CONTENT_TYPE,
      "Cache-Control": CACHE,
      "Access-Control-Allow-Origin": "*",
    },
  });
}
