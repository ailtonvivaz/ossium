import { APP_URL } from "@/lib/constants";

/**
 * RFC 9727 API catalog (application/linkset+json).
 * @see https://www.rfc-editor.org/rfc/rfc9727#appendix-A
 * @see https://www.rfc-editor.org/rfc/rfc9264
 */

export const API_CATALOG_PROFILE = "https://www.rfc-editor.org/info/rfc9727";

/** Prefer base type for scanners; profile is also set when supported. */
export const API_CATALOG_CONTENT_TYPE =
  `application/linkset+json; profile="${API_CATALOG_PROFILE}"`;

export type LinkTarget = {
  href: string;
  type?: string;
  title?: string;
};

export type CatalogEntry = {
  anchor: string;
  "service-desc"?: LinkTarget[];
  "service-doc"?: LinkTarget[];
  status?: LinkTarget[];
  "service-meta"?: LinkTarget[];
};

export type ApiCatalogDocument = {
  linkset: CatalogEntry[];
};

function baseUrl(): string {
  return APP_URL.replace(/\/$/, "");
}

type ApiDef = {
  path: string;
  docPath: string;
  docTitle: string;
  openApiPath?: string; // fragment within openapi.json
};

const PUBLIC_APIS: ApiDef[] = [
  {
    path: "/api/githubTrending",
    docPath: "/home/trending",
    docTitle: "Trending open source repositories",
    openApiPath: "/api/githubTrending",
  },
  {
    path: "/api/githubIssues",
    docPath: "/home/issues",
    docTitle: "GitHub issues search for contribution",
    openApiPath: "/api/githubIssues",
  },
  {
    path: "/api/oss-issues",
    docPath: "/home/issues",
    docTitle: "Curated OSS issues",
    openApiPath: "/api/oss-issues",
  },
  {
    path: "/api/oss-overview",
    docPath: "/home",
    docTitle: "OSS discovery overview",
    openApiPath: "/api/oss-overview",
  },
  {
    path: "/api/githubOverview",
    docPath: "/home",
    docTitle: "GitHub overview metrics",
    openApiPath: "/api/githubOverview",
  },
  {
    path: "/api/contributors",
    docPath: "/home/contributors",
    docTitle: "Contributor profiles and leaderboards",
    openApiPath: "/api/contributors",
  },
  {
    path: "/api/gsoc",
    docPath: "/home/gsoc",
    docTitle: "Google Summer of Code organizations",
    openApiPath: "/api/gsoc",
  },
  {
    path: "/api/bounties",
    docPath: "/home/bounties",
    docTitle: "Open source bounties",
    openApiPath: "/api/bounties",
  },
  {
    path: "/api/marketplace",
    docPath: "/home/marketplace",
    docTitle: "OSS marketplace listings",
    openApiPath: "/api/marketplace",
  },
  {
    path: "/api/forum/posts",
    docPath: "/home/forum",
    docTitle: "Community forum posts",
    openApiPath: "/api/forum/posts",
  },
];

/**
 * Build the RFC 9727 linkset document.
 * Each entry: anchor + service-desc (OpenAPI) + service-doc + status.
 */
export function buildApiCatalogDocument(): ApiCatalogDocument {
  const base = baseUrl();
  const openapi = `${base}/openapi.json`;
  const health = `${base}/api/health`;
  const about = `${base}/about`;

  const entries: CatalogEntry[] = PUBLIC_APIS.map((api) => ({
    anchor: `${base}${api.path}`,
    "service-desc": [
      {
        href: openapi,
        type: "application/vnd.oai.openapi+json",
        title: "OpenAPI 3.1 description of public ossium APIs",
      },
    ],
    "service-doc": [
      {
        href: `${base}${api.docPath}`,
        type: "text/html",
        title: api.docTitle,
      },
      {
        href: about,
        type: "text/html",
        title: "About ossium (product overview)",
      },
    ],
    status: [
      {
        href: health,
        type: "application/json",
        title: "Service health",
      },
    ],
  }));

  // Platform-level entry for the health/status API itself
  entries.push({
    anchor: health,
    "service-desc": [
      {
        href: openapi,
        type: "application/vnd.oai.openapi+json",
        title: "OpenAPI 3.1 — includes /api/health",
      },
    ],
    "service-doc": [
      {
        href: about,
        type: "text/html",
        title: "About ossium",
      },
    ],
    status: [
      {
        href: health,
        type: "application/json",
        title: "Self status",
      },
    ],
  });

  return { linkset: entries };
}

export function apiCatalogLinkHeader(): string {
  return [
    `</.well-known/api-catalog>; rel="api-catalog"`,
    `</openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json"`,
    `</about>; rel="service-doc"; type="text/html"`,
    `</api/health>; rel="status"; type="application/json"`,
  ].join(", ");
}

/** OpenAPI 3.1 document for public, machine-callable surfaces. */
export function buildOpenApiDocument() {
  const base = baseUrl();

  return {
    openapi: "3.1.0",
    info: {
      title: "ossium public API",
      description:
        "Public HTTP APIs for open source discovery, GSoC data, bounties, contributors, and community features. Core listing endpoints are usable without authentication; some features require a session.",
      version: "1.0.0",
      contact: {
        name: "ossium",
        url: base,
        email: "help@ossium.in",
      },
    },
    servers: [{ url: base, description: "Production" }],
    externalDocs: {
      description: "Product overview",
      url: `${base}/about`,
    },
    tags: [
      { name: "discovery", description: "Repository and issue discovery" },
      { name: "programs", description: "GSoC and OSS programs" },
      { name: "community", description: "Contributors, forum, marketplace" },
      { name: "system", description: "Health and rate-limit status" },
    ],
    paths: {
      "/api/health": {
        get: {
          tags: ["system"],
          summary: "Service health",
          operationId: "getHealth",
          responses: {
            "200": {
              description: "Service is healthy",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      status: { type: "string", example: "ok" },
                      service: { type: "string", example: "ossium" },
                      time: { type: "string", format: "date-time" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/rate-limit": {
        get: {
          tags: ["system"],
          summary: "Client rate-limit status",
          operationId: "getRateLimit",
          responses: {
            "200": { description: "Current rate-limit counters for the caller" },
          },
        },
      },
      "/api/githubTrending": {
        get: {
          tags: ["discovery"],
          summary: "Trending GitHub repositories",
          operationId: "getGithubTrending",
          responses: {
            "200": { description: "GitHub search payload of trending repos" },
            "503": { description: "Upstream GitHub tokens unavailable" },
          },
        },
      },
      "/api/githubIssues": {
        get: {
          tags: ["discovery"],
          summary: "Search GitHub issues for contribution",
          operationId: "getGithubIssues",
          parameters: [
            {
              name: "q",
              in: "query",
              schema: { type: "string" },
              description: "Search query / filters",
            },
          ],
          responses: {
            "200": { description: "Issue search results" },
            "400": { description: "Invalid query" },
          },
        },
      },
      "/api/oss-issues": {
        get: {
          tags: ["discovery"],
          summary: "Curated open source issues",
          operationId: "getOssIssues",
          responses: {
            "200": { description: "Curated issue list" },
          },
        },
      },
      "/api/oss-overview": {
        get: {
          tags: ["discovery"],
          summary: "OSS discovery overview payload",
          operationId: "getOssOverview",
          responses: { "200": { description: "Overview data" } },
        },
      },
      "/api/githubOverview": {
        get: {
          tags: ["discovery"],
          summary: "GitHub overview metrics",
          operationId: "getGithubOverview",
          responses: { "200": { description: "Overview metrics" } },
        },
      },
      "/api/contributors": {
        get: {
          tags: ["community"],
          summary: "Contributor leaderboard",
          operationId: "listContributors",
          parameters: [
            {
              name: "page",
              in: "query",
              schema: { type: "integer", minimum: 1 },
            },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 100 },
            },
            {
              name: "q",
              in: "query",
              schema: { type: "string" },
              description: "Name / username search",
            },
          ],
          responses: { "200": { description: "Paginated contributors" } },
        },
      },
      "/api/gsoc": {
        get: {
          tags: ["programs"],
          summary: "GSoC organizations",
          operationId: "listGsocOrgs",
          responses: { "200": { description: "Aggregated GSoC org list" } },
        },
      },
      "/api/bounties": {
        get: {
          tags: ["programs"],
          summary: "Open source bounties",
          operationId: "listBounties",
          responses: { "200": { description: "Bounty listings" } },
        },
      },
      "/api/marketplace": {
        get: {
          tags: ["community"],
          summary: "Marketplace listings",
          operationId: "listMarketplace",
          responses: { "200": { description: "Marketplace jobs/listings" } },
        },
      },
      "/api/forum/posts": {
        get: {
          tags: ["community"],
          summary: "Forum posts",
          operationId: "listForumPosts",
          responses: { "200": { description: "Forum post list" } },
        },
      },
      "/.well-known/api-catalog": {
        get: {
          tags: ["system"],
          summary: "RFC 9727 API catalog (linkset+json)",
          operationId: "getApiCatalog",
          responses: {
            "200": {
              description: "API catalog linkset",
              content: {
                "application/linkset+json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/.well-known/openid-configuration": {
        get: {
          tags: ["system"],
          summary: "OpenID Connect Discovery metadata",
          operationId: "getOpenIdConfiguration",
          responses: {
            "200": {
              description: "OIDC discovery document",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
      "/.well-known/oauth-authorization-server": {
        get: {
          tags: ["system"],
          summary: "OAuth 2.0 Authorization Server Metadata (RFC 8414)",
          operationId: "getOAuthAuthorizationServer",
          responses: {
            "200": {
              description: "OAuth AS metadata",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
      "/.well-known/jwks.json": {
        get: {
          tags: ["system"],
          summary: "JSON Web Key Set",
          operationId: "getJwks",
          responses: {
            "200": {
              description: "JWKS",
              content: {
                "application/jwk-set+json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
      "/.well-known/oauth-protected-resource": {
        get: {
          tags: ["system"],
          summary: "OAuth 2.0 Protected Resource Metadata (RFC 9728)",
          operationId: "getOAuthProtectedResource",
          responses: {
            "200": {
              description:
                "resource, authorization_servers, scopes_supported, bearer methods",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
      "/auth.md": {
        get: {
          tags: ["system"],
          summary: "Auth.md agent registration skill (Markdown)",
          operationId: "getAuthMd",
          responses: {
            "200": {
              description: "Agent registration instructions",
              content: {
                "text/markdown": { schema: { type: "string" } },
              },
            },
          },
        },
      },
      "/.well-known/mcp/server-card.json": {
        get: {
          tags: ["system"],
          summary: "MCP Server Card (SEP-1649)",
          operationId: "getMcpServerCard",
          responses: {
            "200": {
              description: "serverInfo, transport, capabilities",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
      "/.well-known/mcp.json": {
        get: {
          tags: ["system"],
          summary: "MCP discovery companion card",
          operationId: "getMcpJson",
          responses: {
            "200": {
              description: "Alternate MCP discovery document",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
      "/.well-known/agent-skills/index.json": {
        get: {
          tags: ["system"],
          summary: "Agent Skills discovery index (v0.2.0)",
          operationId: "getAgentSkillsIndex",
          responses: {
            "200": {
              description: "$schema + skills[] with name, type, description, url, digest",
              content: {
                "application/json": { schema: { type: "object" } },
              },
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        sessionCookie: {
          type: "apiKey",
          in: "cookie",
          name: "better-auth.session_token",
          description:
            "Session cookie issued after interactive sign-in at /auth (Google or GitHub via Better Auth).",
        },
      },
    },
  };
}
