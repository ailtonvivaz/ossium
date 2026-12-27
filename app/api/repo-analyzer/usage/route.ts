import { getAnalyzerAccess } from "@/lib/repo-analyzer/access";
import { getSession } from "@/lib/session";

/** Daily remaining analyses + tier (tier mirrors session premium). */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const access = await getAnalyzerAccess(request);

    return Response.json(
      {
        tier: access.tier,
        isPremium: access.isPremium,
        limit: access.limit,
        remaining: access.remaining,
        features: access.features,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    console.error("Usage check failed:", error);
    return Response.json(
      { error: "Failed to check usage" },
      { status: 500 },
    );
  }
}
