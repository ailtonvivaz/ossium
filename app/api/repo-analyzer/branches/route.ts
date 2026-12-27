import { fetchRepoMetadata, fetchRepoBranches } from "@/lib/repo-analyzer/github";
import { validateAndParseUrl } from "@/lib/repo-analyzer/request-validators";
import {
  checkBurstRateLimit,
  getAnalyzerClientIp,
} from "@/lib/repo-analyzer/rate-limit";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const clientIP = getAnalyzerClientIp(request);
  const rateLimit = checkBurstRateLimit(clientIP);

  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const { url } = body as { url?: string };

    if (!url) {
      return Response.json({ error: "URL is required" }, { status: 400 });
    }

    const { owner, repo } = validateAndParseUrl(url);
    const metadata = await fetchRepoMetadata(owner, repo);
    const branches = await fetchRepoBranches(
      owner,
      repo,
      metadata.defaultBranch,
    );

    return Response.json(
      {
        branches,
        defaultBranch: metadata.defaultBranch,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    console.error("Error fetching branches:", error);
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch branches",
      },
      { status: 400 },
    );
  }
}
