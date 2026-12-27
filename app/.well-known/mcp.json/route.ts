import { NextResponse } from "next/server";
import { buildMcpJsonCard, MCP_CARD_CACHE } from "@/lib/mcp-server-card";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * Companion MCP discovery document at /.well-known/mcp.json
 * (older / alternate path; primary is /.well-known/mcp/server-card.json)
 */
export async function GET() {
  const body = JSON.stringify(buildMcpJsonCard(), null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": MCP_CARD_CACHE,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      Link: '</.well-known/mcp/server-card.json>; rel="canonical"',
    },
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": MCP_CARD_CACHE,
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
