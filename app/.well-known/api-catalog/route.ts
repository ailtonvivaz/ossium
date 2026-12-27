import { NextResponse } from "next/server";
import {
  API_CATALOG_CONTENT_TYPE,
  apiCatalogLinkHeader,
  buildApiCatalogDocument,
} from "@/lib/api-catalog";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

const CACHE = "public, max-age=3600, stale-while-revalidate=86400";

/**
 * RFC 9727 well-known API catalog.
 * GET /.well-known/api-catalog → application/linkset+json
 *
 * @see https://www.rfc-editor.org/rfc/rfc9727
 * @see https://isitagentready.com/.well-known/agent-skills/api-catalog/SKILL.md
 */
function catalogResponse() {
  const body = JSON.stringify(buildApiCatalogDocument());
  // Use NextResponse (not .json) so Content-Type stays application/linkset+json
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": API_CATALOG_CONTENT_TYPE,
      Link: apiCatalogLinkHeader(),
      "Cache-Control": CACHE,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    },
  });
}

export async function GET() {
  return catalogResponse();
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": API_CATALOG_CONTENT_TYPE,
      Link: apiCatalogLinkHeader(),
      "Cache-Control": CACHE,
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
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}
