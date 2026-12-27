/**
 * WebMCP tool definitions for ossium.
 * Exposed via document/navigator.modelContext on page load.
 */

export type WebMcpTool = {
  name: string;
  title?: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<unknown>;
  annotations?: {
    readOnlyHint?: boolean;
    untrustedContentHint?: boolean;
  };
};

const KNOWN_PATHS: Record<string, string> = {
  home: "/home",
  trending: "/home/trending",
  issues: "/home/issues",
  gsoc: "/home/gsoc",
  bounties: "/home/bounties",
  contributors: "/home/contributors",
  programs: "/home/oss-programs",
  resources: "/home/resources",
  forum: "/home/forum",
  marketplace: "/home/marketplace",
  about: "/about",
  contact: "/contact",
  auth: "/auth",
  root: "/",
};

async function fetchJson(path: string): Promise<unknown> {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* keep text */
  }
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: typeof body === "object" && body ? body : text.slice(0, 500),
    };
  }
  return { ok: true, status: res.status, data: body };
}

/**
 * Same-origin relative navigation only.
 * Rejects protocol-relative (//evil.com) and absolute URLs to avoid open redirects.
 */
function navigate(
  path: string,
): { ok: true; navigatedTo: string } | { ok: false; error: string } {
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\") ||
    path.includes("://") ||
    /[\0-\x1f]/.test(path)
  ) {
    return {
      ok: false,
      error: "Only same-origin paths starting with a single / are allowed",
    };
  }
  if (typeof window !== "undefined") {
    window.location.assign(path);
  }
  return { ok: true, navigatedTo: path };
}

/** Build tools bound to the current origin (client-side). */
export function createOssiumWebMcpTools(): WebMcpTool[] {
  return [
    {
      name: "navigate_ossium",
      title: "Navigate ossium",
      description:
        "Navigate the browser to a key ossium page. Use destinations: home, trending, issues, dashboard, gsoc, bounties, contributors, programs, resources, forum, marketplace, blog, about, contact, auth, root. Or pass a path starting with /.",
      inputSchema: {
        type: "object",
        properties: {
          destination: {
            type: "string",
            description:
              "Named destination (trending, gsoc, chat, …) or a site path like /home/issues",
          },
        },
        required: ["destination"],
      },
      annotations: { readOnlyHint: false },
      execute: async (input) => {
        const dest = String(input.destination || "").trim();
        if (!dest) return { ok: false, error: "destination is required" };
        // Named destinations or same-origin paths only (no absolute / protocol-relative URLs)
        if (dest.startsWith("/")) {
          // Blog lives on its own domain — forward path-form blog URLs too.
          if (dest === "/blog" || dest.startsWith("/blog/")) {
            const target =
              dest === "/blog"
                ? "https://blog.ossium.in/"
                : `https://blog.ossium.in/${dest.slice("/blog/".length)}`;
            if (typeof window !== "undefined") {
              window.location.assign(target);
            }
            return { ok: true, navigatedTo: target };
          }
          return navigate(dest);
        }
        if (/^https?:\/\//i.test(dest) || dest.startsWith("//")) {
          return {
            ok: false,
            error: "Absolute and protocol-relative URLs are not allowed",
          };
        }
        const key = dest.toLowerCase().replace(/^\/+/, "");
        if (key === "blog") {
          if (typeof window !== "undefined") {
            window.location.assign("https://blog.ossium.in/");
          }
          return { ok: true, navigatedTo: "https://blog.ossium.in/" };
        }
        const path = KNOWN_PATHS[key];
        if (!path) {
          return {
            ok: false,
            error: `Unknown destination "${dest}"`,
            allowed: Object.keys(KNOWN_PATHS),
          };
        }
        return navigate(path);
      },
    },
    {
      name: "get_site_overview",
      title: "Site overview",
      description:
        "Return a structured overview of ossium: what it is, key URLs, discovery surfaces (llms.txt, API catalog, MCP, auth.md), and free-vs-login features.",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: { readOnlyHint: true },
      execute: async () => {
        const origin =
          typeof window !== "undefined" ? window.location.origin : "";
        return {
          ok: true,
          name: "ossium",
          tagline: "The True OSS Helper",
          description:
            "Discover open source projects, browse GSoC orgs and bounties. Core features free; most work without login.",
          urls: {
            home: `${origin}/home`,
            trending: `${origin}/home/trending`,
            issues: `${origin}/home/issues`,
            gsoc: `${origin}/home/gsoc`,
            blog: "https://blog.ossium.in/",
            llmsTxt: `${origin}/llms.txt`,
            apiCatalog: `${origin}/.well-known/api-catalog`,
            openapi: `${origin}/openapi.json`,
            mcpServerCard: `${origin}/.well-known/mcp/server-card.json`,
            authMd: `${origin}/auth.md`,
            agentSkills: `${origin}/.well-known/agent-skills/index.json`,
          },
          contact: "help@ossium.in",
        };
      },
    },
    {
      name: "list_trending_repos",
      title: "List trending repositories",
      description:
        "Fetch trending open source GitHub repositories from the ossium API (recent high-star activity).",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: {
        readOnlyHint: true,
        untrustedContentHint: true,
      },
      execute: async () => fetchJson("/api/githubTrending"),
    },
    {
      name: "search_oss_issues",
      title: "Search OSS issues",
      description:
        "Fetch curated or searchable open source issues for contribution from ossium APIs.",
      inputSchema: {
        type: "object",
        properties: {
          q: {
            type: "string",
            description: "Optional search query string for GitHub issues API",
          },
        },
      },
      annotations: {
        readOnlyHint: true,
        untrustedContentHint: true,
      },
      execute: async (input) => {
        const q = input.q ? String(input.q) : "";
        if (q) {
          const params = new URLSearchParams({ q });
          return fetchJson(`/api/githubIssues?${params.toString()}`);
        }
        return fetchJson("/api/oss-issues");
      },
    },
    {
      name: "list_gsoc_organizations",
      title: "List GSoC organizations",
      description:
        "List Google Summer of Code organizations available on ossium.",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: {
        readOnlyHint: true,
        untrustedContentHint: true,
      },
      execute: async () => fetchJson("/api/gsoc"),
    },
    {
      name: "list_bounties",
      title: "List bounties",
      description: "List open source bounty opportunities from ossium.",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: {
        readOnlyHint: true,
        untrustedContentHint: true,
      },
      execute: async () => fetchJson("/api/bounties"),
    },
    {
      name: "list_contributors",
      title: "List contributors",
      description:
        "List contributor leaderboard entries from ossium (optional name search).",
      inputSchema: {
        type: "object",
        properties: {
          q: {
            type: "string",
            description: "Optional name or username filter",
          },
          page: {
            type: "integer",
            description: "Page number (default 1)",
            minimum: 1,
          },
        },
      },
      annotations: {
        readOnlyHint: true,
        untrustedContentHint: true,
      },
      execute: async (input) => {
        const params = new URLSearchParams();
        if (input.q) params.set("q", String(input.q));
        if (input.page) params.set("page", String(input.page));
        const qs = params.toString();
        return fetchJson(`/api/contributors${qs ? `?${qs}` : ""}`);
      },
    },
    {
      name: "get_discovery_links",
      title: "Agent discovery links",
      description:
        "Return machine-readable discovery URLs for this origin (llms.txt, API catalog, OAuth, MCP, agent skills, auth.md).",
      inputSchema: {
        type: "object",
        properties: {},
      },
      annotations: { readOnlyHint: true },
      execute: async () => {
        const origin =
          typeof window !== "undefined" ? window.location.origin : "";
        return {
          ok: true,
          links: {
            llmsTxt: `${origin}/llms.txt`,
            llmsFullTxt: `${origin}/llms-full.txt`,
            aiTxt: `${origin}/ai.txt`,
            apiCatalog: `${origin}/.well-known/api-catalog`,
            openapi: `${origin}/openapi.json`,
            health: `${origin}/api/health`,
            openidConfiguration: `${origin}/.well-known/openid-configuration`,
            oauthAuthorizationServer: `${origin}/.well-known/oauth-authorization-server`,
            oauthProtectedResource: `${origin}/.well-known/oauth-protected-resource`,
            mcpServerCard: `${origin}/.well-known/mcp/server-card.json`,
            agentSkills: `${origin}/.well-known/agent-skills/index.json`,
            authMd: `${origin}/auth.md`,
          },
        };
      },
    },
  ];
}
