import { NextRequest, NextResponse } from "next/server";
import { parseCategoriesParam } from "@/lib/oss-categories";
import { validatePagination } from "@/lib/security";
import {
  REPO_CACHE_TTL,
  CONCURRENCY,
  MetaFilterOpts,
  Ranked,
  uniqueEntries,
  fairScore,
  mapPool,
  isHydratedMeta,
  readCachedRepos,
  resolveRepo,
  stubRepo,
  isStubLike,
  parseOptionalNonNegInt,
  parseTopicsParam,
  VALID_POPULARITY,
  metaFiltersActive,
  matchesMetaFilters,
  hydrateMissingMetas,
} from "@/lib/oss-overview";
import { sanitizeInput } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get("q") || "";
    const rawLanguage = searchParams.get("language") || "";
    const rawPopularity = searchParams.get("popularity") || "";
    const rawTopics = searchParams.get("topics") || "";
    const rawCategory = searchParams.get("category") || "";
    const rawPage = parseInt(searchParams.get("page") || "1", 10);
    const rawPerPage = parseInt(searchParams.get("per_page") || "30", 10);
    const rawOffset = searchParams.get("offset");
    const parsedOffset =
      rawOffset !== null && rawOffset !== ""
        ? parseInt(rawOffset, 10)
        : NaN;

    const query = sanitizeInput(rawQuery).toLowerCase();
    const language = sanitizeInput(rawLanguage).toLowerCase();
    const popularityRaw = sanitizeInput(rawPopularity).toLowerCase();
    const popularity = VALID_POPULARITY.has(popularityRaw) ? popularityRaw : "";
    const topics = parseTopicsParam(rawTopics);
    const categories = parseCategoriesParam(sanitizeInput(rawCategory));

    const CAP = 10_000_000;
    let minStars = parseOptionalNonNegInt(searchParams.get("min_stars"));
    let maxStars = parseOptionalNonNegInt(searchParams.get("max_stars"));
    let minIssues = parseOptionalNonNegInt(searchParams.get("min_issues"));
    let maxIssues = parseOptionalNonNegInt(searchParams.get("max_issues"));
    let minPrs = parseOptionalNonNegInt(searchParams.get("min_prs"));
    let maxPrs = parseOptionalNonNegInt(searchParams.get("max_prs"));

    const clampOpt = (n: number | null) =>
      n === null ? null : Math.min(n, CAP);
    minStars = clampOpt(minStars);
    maxStars = clampOpt(maxStars);
    minIssues = clampOpt(minIssues);
    maxIssues = clampOpt(maxIssues);
    minPrs = clampOpt(minPrs);
    maxPrs = clampOpt(maxPrs);

    const normalizeRange = (
      min: number | null,
      max: number | null
    ): [number | null, number | null] => {
      if (min !== null && max !== null && min > max) return [max, min];
      return [min, max];
    };
    [minStars, maxStars] = normalizeRange(minStars, maxStars);
    [minIssues, maxIssues] = normalizeRange(minIssues, maxIssues);
    [minPrs, maxPrs] = normalizeRange(minPrs, maxPrs);

    const { sanitizedPage: page, sanitizedPerPage: perPage } =
      validatePagination(rawPage, Math.min(rawPerPage, 50));

    let entries = uniqueEntries();

    if (categories.length > 0) {
      const catSet = new Set<string>(categories);
      entries = entries.filter((entry) => {
        const c = String(entry.category || "").trim().toLowerCase();
        return c ? catSet.has(c) : false;
      });
    }

    if (query) {
      entries = entries.filter((entry) => {
        const repoName = entry.repo.split("/")[1]?.toLowerCase() || "";
        const full = entry.repo.toLowerCase();
        const company = (entry.company || "").toLowerCase();
        const category = (entry.category || "").toLowerCase();
        return (
          repoName.includes(query) ||
          full.includes(query) ||
          company.includes(query) ||
          category.includes(query)
        );
      });
    }

    const cachedMetas = await readCachedRepos(entries);

    let ranked: Ranked[] = entries.map((entry, i) => ({
      entry,
      meta: cachedMetas[i],
    }));

    const filterOpts: MetaFilterOpts = {
      language,
      popularity,
      minStars,
      maxStars,
      minIssues,
      maxIssues,
      minPrs,
      maxPrs,
      topics,
    };

    if (metaFiltersActive(filterOpts)) {
      ranked = await hydrateMissingMetas(ranked);
    }

    ranked = ranked.filter((r) => matchesMetaFilters(r.meta, filterOpts));

    ranked.sort((a, b) => {

      const aHas = a.meta && isHydratedMeta(a.meta) ? 1 : 0;
      const bHas = b.meta && isHydratedMeta(b.meta) ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;

      if (a.meta && b.meta && isHydratedMeta(a.meta) && isHydratedMeta(b.meta)) {
        return fairScore(b.meta) - fairScore(a.meta);
      }
      return a.entry.repo.localeCompare(b.entry.repo);
    });

    const total = ranked.length;
    const useOffset = Number.isFinite(parsedOffset) && parsedOffset >= 0;
    const start = useOffset
      ? Math.min(Math.floor(parsedOffset), total)
      : (() => {
          const totalPagesByPage =
            total === 0 ? 0 : Math.max(1, Math.ceil(total / perPage));
          const safePage =
            totalPagesByPage === 0
              ? 1
              : Math.min(Math.max(1, page), totalPagesByPage);
          return (safePage - 1) * perPage;
        })();
    const pageSlice = ranked.slice(start, start + perPage);
    const totalPages =
      total === 0 ? 0 : Math.max(1, Math.ceil(total / perPage));
    const safePage = useOffset
      ? Math.floor(start / perPage) + 1
      : total === 0
        ? 1
        : Math.min(Math.max(1, page), totalPages);
    const hasMore = start + perPage < total;

    const repos = await mapPool(pageSlice, CONCURRENCY, async ({ entry, meta }) => {
      const resolved = await resolveRepo(entry, meta, true);
      return resolved ?? stubRepo(entry);
    });

    const hydratedCount = repos.filter((r) => !isStubLike(r)).length;
    const mostlyStubs = repos.length > 0 && hydratedCount < Math.ceil(repos.length / 2);

    const response = NextResponse.json({
      repos,
      total,
      page: safePage,
      offset: start,
      per_page: perPage,
      total_pages: Math.max(1, totalPages),
      has_more: hasMore,
      updatedAt: new Date().toISOString(),
      cache_ttl_seconds: REPO_CACHE_TTL,
      hydrated: hydratedCount,
      incomplete: mostlyStubs,
    });

    if (mostlyStubs) {
      response.headers.set("Cache-Control", "private, no-store, max-age=0");
    } else {
      response.headers.set(
        "Cache-Control",
        "public, s-maxage=60, stale-while-revalidate=300"
      );
    }
    return response;
  } catch (error) {
    console.error("[oss-overview]", error);
    return NextResponse.json(
      { error: "Failed to load OSS overview" },
      { status: 500 }
    );
  }
}
