import { NextResponse } from "next/server";
import {
  AGENT_SKILLS_CACHE,
  buildAgentSkillsIndex,
} from "@/lib/agent-skills";

export const runtime = "nodejs";
// Dynamic so digests always match on-disk SKILL.md after deploys
export const dynamic = "force-dynamic";

/**
 * Agent Skills Discovery index (RFC draft v0.2.0)
 * GET /.well-known/agent-skills/index.json
 *
 * @see https://github.com/cloudflare/agent-skills-discovery-rfc
 * @see https://isitagentready.com/.well-known/agent-skills/agent-skills/SKILL.md
 */
export async function GET() {
  const body = JSON.stringify(buildAgentSkillsIndex(), null, 2);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": AGENT_SKILLS_CACHE,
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
      "Cache-Control": AGENT_SKILLS_CACHE,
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
