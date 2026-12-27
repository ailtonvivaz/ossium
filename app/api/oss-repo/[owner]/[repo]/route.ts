import { NextRequest, NextResponse } from "next/server";
import OSS from "@/data/OSS.json";
import { getGithubTokens } from "@/lib/github/tokens";
import { redis, setOptimizedCache } from "@/lib/redis";
import {
  CACHE_TTL,
  CACHE_PREFIX,
  DEFAULT_PER_PAGE,
  OSSEntry,
  Resource,
  sanitizeSegment,
  relativeTime,
  parsePage,
  parsePerPage,
  ghJson,
  fetchOpenIssuesPage,
  fetchOpenPrsPage,
  fetchContributorsTotal,
  fetchContributorsPage,
  fetchRepoMarkdown,
  fetchReadme,
  fetchCommitActivity,
  fetchParticipation,
  fetchGraphqlAnalytics,
  buildInsights,
} from "@/lib/oss-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ owner: string; repo: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  try {
    const { owner: rawOwner, repo: rawRepo } = await ctx.params;
    const owner = sanitizeSegment(rawOwner);
    const repo = sanitizeSegment(rawRepo);
    if (!owner || !repo) {
      return NextResponse.json({ error: "Invalid repository" }, { status: 400 });
    }

    const fullName = `${owner}/${repo}`;
    const sp = req.nextUrl.searchParams;
    const resource = (sp.get("resource") || "").toLowerCase() as Resource | "";
    const page = parsePage(sp.get("page"));
    const perPage = parsePerPage(sp.get("per_page"));

    const token = getGithubTokens();
    if (!token) {
      return NextResponse.json(
        { error: "GitHub token not configured" },
        { status: 503 },
      );
    }

    if (resource === "issues" || resource === "prs" || resource === "contributors") {
      const meta = await ghJson<{ private?: boolean; visibility?: string }>(
        token,
        `https://api.github.com/repos/${owner}/${repo}`,
      );
      if (
        !meta.ok ||
        meta.data.private === true ||
        meta.data.visibility === "private"
      ) {
        return NextResponse.json(
          { error: "Repository not found" },
          { status: meta.ok ? 404 : meta.status === 404 ? 404 : 502 },
        );
      }

      if (resource === "issues") {
        const result = await fetchOpenIssuesPage(token, fullName, page, perPage);
        return NextResponse.json({
          resource: "issues",
          page,
          per_page: perPage,
          items: result.items,
          total_count: result.total_count,
          has_more: result.has_more,
        });
      }
      if (resource === "prs") {
        const result = await fetchOpenPrsPage(token, owner, repo, page, perPage);
        let total_count = result.total_count;
        if (page === 1) {
          const prSearch = await ghJson<{ total_count?: number }>(
            token,
            `https://api.github.com/search/issues?q=${encodeURIComponent(
              `repo:${fullName} is:pr is:open`,
            )}&per_page=1`,
          );
          if (prSearch.ok && typeof prSearch.data.total_count === "number") {
            total_count = prSearch.data.total_count;
          }
        }
        return NextResponse.json({
          resource: "prs",
          page,
          per_page: perPage,
          items: result.items,
          total_count,
          has_more:
            total_count != null
              ? page * perPage < total_count
              : result.has_more,
        });
      }
      const [result, totalCount] = await Promise.all([
        fetchContributorsPage(token, owner, repo, page, perPage),
        fetchContributorsTotal(token, owner, repo),
      ]);
      const total_count =
        totalCount ??
        result.total_count ??
        (result.has_more ? null : result.items.length);
      return NextResponse.json({
        resource: "contributors",
        page,
        per_page: perPage,
        items: result.items,
        total_count,
        has_more:
          total_count != null
            ? page * perPage < total_count
            : result.has_more,
      });
    }

    const cacheKey = `${CACHE_PREFIX}${fullName.toLowerCase()}`;
    try {
      const cached = await redis.get(cacheKey);
      if (cached && typeof cached === "object") {
        const c = cached as {
          issues?: { items?: unknown[] };
          prs?: { items?: unknown[] };
          readme_html?: string | null;
          readme_markdown?: string | null;
          analytics?: unknown;
        };
        if (
          c.issues &&
          c.prs &&
          c.analytics &&
          ("readme_html" in c || "readme_markdown" in c)
        ) {
          return NextResponse.json(cached);
        }
      }
    } catch {
      /* ignore */
    }

    const base = `https://api.github.com/repos/${owner}/${repo}`;

    const [
      repoRes,
      langRes,
      issuesPage,
      prsPage,
      contribPage,
      commitsRes,
      readme,
      contributingFile,
      prCountSearch,
      commitActivity,
      participation,
      gqlAnalytics,
      contributorsTotal,
    ] = await Promise.all([
      ghJson<Record<string, unknown>>(token, base),
      ghJson<Record<string, number>>(token, `${base}/languages`),
      fetchOpenIssuesPage(token, fullName, 1, DEFAULT_PER_PAGE),
      fetchOpenPrsPage(token, owner, repo, 1, DEFAULT_PER_PAGE),
      fetchContributorsPage(token, owner, repo, 1, DEFAULT_PER_PAGE),
      ghJson<{ commit?: { author?: { date?: string } }; sha?: string }[]>(
        token,
        `${base}/commits?per_page=1`,
      ),
      fetchReadme(token, owner, repo),
      fetchRepoMarkdown(token, owner, repo, [
        "CONTRIBUTING.md",
        "Contributing.md",
        "contributing.md",
        ".github/CONTRIBUTING.md",
        "docs/CONTRIBUTING.md",
        "CONTRIBUTING.MD",
      ]),
      ghJson<{ total_count?: number }>(
        token,
        `https://api.github.com/search/issues?q=${encodeURIComponent(
          `repo:${fullName} is:pr is:open`,
        )}&per_page=1`,
      ),
      fetchCommitActivity(token, owner, repo),
      fetchParticipation(token, owner, repo),
      fetchGraphqlAnalytics(token, owner, repo),
      fetchContributorsTotal(token, owner, repo),
    ]);

    if (!repoRes.ok) {
      const status = repoRes.status === 404 ? 404 : 502;
      return NextResponse.json(
        {
          error:
            repoRes.status === 404
              ? "Repository not found"
              : "Failed to load repository from GitHub",
        },
        { status },
      );
    }

    const r = repoRes.data;

    if (r.private === true || r.visibility === "private") {
      return NextResponse.json(
        { error: "Repository not found" },
        { status: 404 },
      );
    }

    let openPrsCount = prsPage.items.length;
    if (prCountSearch.ok && typeof prCountSearch.data.total_count === "number") {
      openPrsCount = prCountSearch.data.total_count;
    }

    const openIssuesOnly = issuesPage.ok
      ? issuesPage.total_count
      : Math.max(
          0,
          (Number(r.open_issues_count) || 0) - openPrsCount,
        );

    const languages = langRes.ok ? langRes.data : {};
    let languageList = Object.entries(languages)
      .sort((a, b) => b[1] - a[1])
      .map(([name, bytes]) => ({ name, bytes }));

    if (languageList.length === 0 && gqlAnalytics?.languages?.length) {
      languageList = gqlAnalytics.languages.map((l) => ({
        name: l.name,
        bytes: l.bytes,
      }));
    }

    const lastCommitAt =
      commitsRes.ok && commitsRes.data[0]?.commit?.author?.date
        ? commitsRes.data[0].commit!.author!.date!
        : typeof r.pushed_at === "string"
          ? r.pushed_at
          : gqlAnalytics?.pushed_at || null;

    const catalog = (OSS as OSSEntry[]).find(
      (e) => e.repo?.toLowerCase() === fullName.toLowerCase(),
    );

    const ownerLogin =
      (r.owner as { login?: string } | undefined)?.login || owner;
    const ownerAvatar =
      (r.owner as { avatar_url?: string } | undefined)?.avatar_url ||
      `https://github.com/${ownerLogin}.png`;

    const license =
      (r.license as { spdx_id?: string; name?: string } | null)?.spdx_id ||
      (r.license as { name?: string } | null)?.name ||
      null;

    const stars = Number(r.stargazers_count) || 0;
    const forks = Number(r.forks_count) || 0;

    const openIssuesFinal =
      gqlAnalytics && typeof gqlAnalytics.open_issues === "number"
        ? gqlAnalytics.open_issues
        : openIssuesOnly;
    const openPrsFinal =
      gqlAnalytics && typeof gqlAnalytics.open_prs === "number"
        ? gqlAnalytics.open_prs
        : openPrsCount;

    const contribItems = contribPage.items;
    const contribSum = contribItems.reduce(
      (s, c) => s + (c.contributions || 0),
      0,
    );
    const topContribShare =
      contribSum > 0 && contribItems[0]
        ? Math.round((contribItems[0].contributions / contribSum) * 100)
        : null;

    const insights = buildInsights({
      commitActivity,
      participation,
      gql: gqlAnalytics,
      stars,
      forks,
      topContribShare,
    });

    const commit_activity_weekly = (commitActivity || []).map((w) => ({
      week: w.week,
      total: w.total,
      label: w.week
        ? new Date(w.week * 1000).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })
        : "",
    }));

    const monthlyMap = new Map<string, number>();
    for (const w of commit_activity_weekly) {
      if (!w.week) continue;
      const d = new Date(w.week * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + w.total);
    }
    const commit_activity_monthly = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([key, total]) => {
        const [y, m] = key.split("-");
        const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString(
          "en-US",
          { month: "short", year: "2-digit" },
        );
        return { month: key, label, total };
      });

    const langTotal =
      gqlAnalytics?.languages_total_bytes ||
      languageList.reduce((s, l) => s + l.bytes, 0);
    const language_breakdown = (
      gqlAnalytics?.languages?.length
        ? gqlAnalytics.languages
        : languageList.map((l) => ({
            name: l.name,
            bytes: l.bytes,
            color: null as string | null,
          }))
    ).map((l) => ({
      name: l.name,
      bytes: l.bytes,
      color: "color" in l ? l.color : null,
      percent:
        langTotal > 0 ? Math.round((l.bytes / langTotal) * 1000) / 10 : 0,
    }));

    const analytics = {
      total_issues: gqlAnalytics?.total_issues ?? null,
      open_issues: openIssuesFinal,
      closed_issues: gqlAnalytics?.closed_issues ?? null,
      total_prs: gqlAnalytics?.total_prs ?? null,
      open_prs: openPrsFinal,
      closed_prs: gqlAnalytics?.closed_prs ?? null,
      merged_prs: gqlAnalytics?.merged_prs ?? null,
      total_commits: gqlAnalytics?.total_commits ?? null,
      releases_count: gqlAnalytics?.releases_count ?? null,
      tags_count: gqlAnalytics?.tags_count ?? null,
      disk_usage_kb:
        gqlAnalytics?.disk_usage_kb ??
        (typeof r.size === "number" ? Number(r.size) : null),
      network_count: Number(r.network_count) || 0,
      subscribers_count:
        Number(r.subscribers_count ?? r.watchers_count) || 0,
      size_kb: typeof r.size === "number" ? Number(r.size) : null,
      created_at:
        gqlAnalytics?.created_at ||
        (typeof r.created_at === "string" ? r.created_at : null),
      updated_at:
        gqlAnalytics?.updated_at ||
        (typeof r.updated_at === "string" ? r.updated_at : null),
      pushed_at:
        gqlAnalytics?.pushed_at ||
        (typeof r.pushed_at === "string" ? r.pushed_at : null),
      is_archived: gqlAnalytics?.is_archived ?? Boolean(r.archived),
      is_fork: gqlAnalytics?.is_fork ?? Boolean(r.fork),
      is_template: gqlAnalytics?.is_template ?? Boolean(r.is_template),
      has_issues: gqlAnalytics?.has_issues ?? Boolean(r.has_issues),
      has_wiki: gqlAnalytics?.has_wiki ?? Boolean(r.has_wiki),
      has_projects: gqlAnalytics?.has_projects ?? Boolean(r.has_projects),
      has_discussions:
        gqlAnalytics?.has_discussions ?? Boolean(r.has_discussions),
      has_pages: Boolean(r.has_pages),
      primary_language_color: gqlAnalytics?.primary_language_color ?? null,
      language_breakdown,
      commit_activity_weekly,
      commit_activity_monthly,
      participation: participation
        ? {
            all: participation.all,
            owner: participation.owner,
          }
        : null,
      contributors_sample: contribItems.map((c) => ({
        login: c.login,
        avatar_url: c.avatar_url,
        contributions: c.contributions,
      })),
      insights,
      stats_pending: commitActivity === null && participation === null,
    };

    const payload = {
      full_name: (r.full_name as string) || fullName,
      name: (r.name as string) || repo,
      owner: {
        login: ownerLogin,
        avatar_url: ownerAvatar,
        html_url: `https://github.com/${ownerLogin}`,
      },
      description: (r.description as string) || null,
      html_url: (r.html_url as string) || `https://github.com/${fullName}`,
      homepage: (r.homepage as string) || null,
      language: (r.language as string) || null,
      languages: languageList,
      topics: Array.isArray(r.topics) ? (r.topics as string[]) : [],
      license,
      stargazers_count: stars,
      forks_count: forks,
      watchers_count: Number(r.subscribers_count ?? r.watchers_count) || 0,
      open_issues_count: openIssuesFinal,
      open_prs_count: openPrsFinal,
      default_branch: (r.default_branch as string) || "main",
      created_at:
        typeof r.created_at === "string"
          ? r.created_at
          : gqlAnalytics?.created_at || null,
      updated_at:
        typeof r.updated_at === "string"
          ? r.updated_at
          : gqlAnalytics?.updated_at || null,
      pushed_at:
        typeof r.pushed_at === "string"
          ? r.pushed_at
          : gqlAnalytics?.pushed_at || null,
      last_commit_at: lastCommitAt,
      last_commit_ago: relativeTime(lastCommitAt),
      archived: Boolean(r.archived),
      private: Boolean(r.private),
      visibility: (r.visibility as string) || "public",
      issues: {
        items: issuesPage.items,
        page: 1,
        per_page: DEFAULT_PER_PAGE,
        total_count: openIssuesFinal,
        has_more: issuesPage.has_more,
      },
      prs: {
        items: prsPage.items,
        page: 1,
        per_page: DEFAULT_PER_PAGE,
        total_count: openPrsFinal,
        has_more: openPrsFinal > prsPage.items.length || prsPage.has_more,
      },
      contributors: {
        items: contribPage.items,
        page: 1,
        per_page: DEFAULT_PER_PAGE,
        total_count:
          contributorsTotal ??
          contribPage.total_count ??
          (contribPage.has_more ? null : contribPage.items.length),
        has_more:
          contributorsTotal != null
            ? contribPage.items.length < contributorsTotal
            : contribPage.has_more,
        count: contributorsTotal,
      },
      analytics,
      readme_html: readme.html,
      readme_markdown: readme.markdown,
      contributing_markdown: contributingFile.markdown,
      contributing_path: contributingFile.path,
      catalog: catalog
        ? {
            company: catalog.company || null,
            logo:
              catalog.overrideLogo === "yes" && catalog.logo
                ? catalog.logo
                : null,
          }
        : null,
    };

    try {
      await setOptimizedCache(cacheKey, payload, CACHE_TTL);
    } catch {
      /* non-fatal */
    }

    return NextResponse.json(payload);
  } catch (e) {
    console.error("[oss-repo detail]", e);
    return NextResponse.json(
      { error: "Failed to load repository" },
      { status: 500 },
    );
  }
}
