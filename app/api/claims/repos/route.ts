import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCatalogRepoSet, getUserGithubAccessToken } from "@/lib/claims";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * List GitHub repos the user can admin, filtered to those in the OSS catalog
 * (candidates to claim).
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = await getUserGithubAccessToken(session.user.id);
    if (!token) {
      return NextResponse.json(
        {
          error: "GitHub not connected",
          repos: [],
        },
        { status: 200 }
      );
    }

    const catalog = getCatalogRepoSet();
    const repos: {
      full_name: string;
      private: boolean;
      description: string | null;
      html_url: string;
    }[] = [];

    // Paginate user repos (owner + collaborator)
    for (let page = 1; page <= 5; page++) {
      const res = await fetch(
        `https://api.github.com/user/repos?per_page=100&page=${page}&affiliation=owner,collaborator,organization_member&sort=updated`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "User-Agent": "ossium-App",
          },
          cache: "no-store",
        }
      );
      if (!res.ok) break;
      const batch = (await res.json()) as Array<{
        full_name: string;
        private: boolean;
        description: string | null;
        html_url: string;
        permissions?: { admin?: boolean };
      }>;
      if (!Array.isArray(batch) || batch.length === 0) break;

      for (const r of batch) {
        const key = r.full_name?.toLowerCase();
        if (!key || !catalog.has(key)) continue;
        // Prefer adminable repos; still list owners
        if (r.permissions && r.permissions.admin === false) continue;
        repos.push({
          full_name: r.full_name,
          private: r.private,
          description: r.description,
          html_url: r.html_url,
        });
      }
      if (batch.length < 100) break;
    }

    return NextResponse.json({
      repos,
      catalogSize: catalog.size,
    });
  } catch (e) {
    console.error("[claims/repos]", e);
    return NextResponse.json({ error: "Failed to list repos" }, { status: 500 });
  }
}
