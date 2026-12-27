import { NextRequest, NextResponse } from "next/server";
import {
  estimateMarkdownTokens,
  isMarkdownNegotiablePath,
} from "@/lib/markdown-negotiation";
import { renderPageMarkdown } from "@/lib/render-page-markdown";

export const runtime = "nodejs";

const CACHE = "public, max-age=300, stale-while-revalidate=3600";

/**
 * Internal markdown renderer used by middleware rewrites when
 * Accept: text/markdown is preferred.
 *
 * Direct access: GET /.well-known/markdown?path=/about
 */
export async function GET(request: NextRequest) {
  const pathParam =
    request.nextUrl.searchParams.get("path") ||
    request.nextUrl.searchParams.get("__path") ||
    request.headers.get("x-markdown-path") ||
    "/";

  const pathname = pathParam.startsWith("/") ? pathParam : `/${pathParam}`;
  // Prevent open redirects / path escape
  if (pathname.includes("..")) {
    return new NextResponse("Bad path", { status: 400 });
  }

  if (!isMarkdownNegotiablePath(pathname) && pathname !== "/") {
    // Still allow explicit conversion for document paths that pass the check
    // isMarkdownNegotiablePath("/") is true; non-negotiable return 406
    if (
      pathname.startsWith("/api/") ||
      pathname.startsWith("/_next/")
    ) {
      return new NextResponse("Not Acceptable — path is not HTML content", {
        status: 406,
        headers: { Vary: "Accept" },
      });
    }
  }

  const markdown = renderPageMarkdown(pathname);
  const tokens = estimateMarkdownTokens(markdown);
  // Rough HTML overhead estimate for savings signal (optional)
  const originalTokens = Math.max(tokens, Math.ceil(tokens * 3.5));

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "x-markdown-tokens": String(tokens),
      "x-original-tokens": String(originalTokens),
      Vary: "Accept",
      "Cache-Control": CACHE,
      "content-signal": "ai-train=yes, search=yes, ai-input=yes",
    },
  });
}

export async function HEAD(request: NextRequest) {
  const res = await GET(request);
  return new NextResponse(null, {
    status: res.status,
    headers: res.headers,
  });
}
