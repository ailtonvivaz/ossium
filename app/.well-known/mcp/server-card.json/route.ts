import { NextResponse } from "next/server";
import { buildMcpServerCard, MCP_CARD_CACHE } from "@/lib/mcp-server-card";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * MCP Server Card (SEP-1649 / SEP-2127)
 * GET /.well-known/mcp/server-card.json
 *
 * @see https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2127
 * @see https://isitagentready.com/.well-known/agent-skills/mcp-server-card/SKILL.md
 */
export async function GET() {
  const body = JSON.stringify(buildMcpServerCard(), null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": MCP_CARD_CACHE,
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      Link: '</.well-known/mcp.json>; rel="alternate", </.well-known/oauth-protected-resource>; rel="oauth-protected-resource"',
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
