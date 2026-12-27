import { buildLlmsFullTxt } from "@/lib/content/llms-full";

/** Rebuild daily so blog posts stay current for AEO crawlers. */
export const revalidate = 86400;

/**
 * Expanded llmstxt.org export for answer engines / generative search (AEO).
 * Served at /llms-full.txt — companion to public/llms.txt
 */
export async function GET() {
  const body = buildLlmsFullTxt();

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
