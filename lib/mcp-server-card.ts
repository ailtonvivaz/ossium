import { APP_URL } from "@/lib/constants";

/**
 * MCP Server Card (SEP-1649 / SEP-2127) for agent discovery.
 * Served at /.well-known/mcp/server-card.json
 *
 * @see https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2127
 * @see https://isitagentready.com/.well-known/agent-skills/mcp-server-card/SKILL.md
 */

function base(): string {
  return APP_URL.replace(/\/$/, "");
}

export function buildMcpServerCard() {
  const origin = base();
  const mcpEndpoint = `${origin}/mcp`;

  return {
    $schema: "https://modelcontextprotocol.io/schemas/server-card/v1.0",
    version: "1.0",
    protocolVersion: "2025-06-18",
    supportedProtocolVersions: ["2024-11-05", "2025-03-26", "2025-06-18"],

    // Skill-required: serverInfo.name + serverInfo.version
    serverInfo: {
      name: "ossium",
      title: "ossium",
      version: "1.0.0",
      description:
        "MCP access to ossium open source discovery: trending repos, issues, GSoC orgs, bounties.",
      homepage: origin,
      vendor: {
        name: "ossium",
        url: origin,
      },
    },

    // Skill-required: transport endpoint (Streamable HTTP)
    transport: {
      type: "streamable-http",
      endpoint: mcpEndpoint,
      url: mcpEndpoint,
    },

    // Newer card shapes also use remotes[]
    remotes: [
      {
        type: "streamable-http",
        url: mcpEndpoint,
        supportedProtocolVersions: ["2024-11-05", "2025-03-26", "2025-06-18"],
        authentication: {
          required: false,
          schemes: ["none", "session"],
        },
      },
    ],

    // Skill-required: capabilities (tools / resources / prompts)
    capabilities: {
      tools: { listChanged: false },
      resources: { listChanged: false, subscribe: false },
      prompts: { listChanged: false },
    },

    authentication: {
      required: false,
      type: "optional_session",
      description:
        "Most discovery tools work without auth. Signed-in session cookies unlock user-specific history and protected APIs. See OAuth PRM for protected resources.",
      protected_resource_metadata: `${origin}/.well-known/oauth-protected-resource`,
      authorization_server: origin,
      bearer_methods_supported: ["header"],
    },

    documentation: `${origin}/about`,
    websiteUrl: origin,
    name: "live.ossium/mcp",
    description:
      "Open source discovery MCP server for ossium.in — GitHub trending, contribution issues, GSoC, bounties.",

    tools: [
      {
        name: "search_trending_repos",
        description:
          "List trending open source GitHub repositories (language/topic filters when available).",
      },
      {
        name: "search_issues",
        description:
          "Find open issues suitable for contribution (good first issue style filters).",
      },
      {
        name: "list_gsoc_orgs",
        description:
          "List Google Summer of Code organizations and related program data.",
      },
      {
        name: "list_bounties",
        description: "List open source bounty opportunities.",
      },
      {
        name: "explain_repository",
        description:
          "Explain a public GitHub repository using live README and structure.",
      },
      {
        name: "contribution_guidance",
        description:
          "Guidance on PRs, good first issues, and open source contribution etiquette.",
      },
    ],

    resources: [
      {
        name: "llms.txt",
        uri: `${origin}/llms.txt`,
        description: "LLM-oriented product summary",
        mimeType: "text/plain",
      },
      {
        name: "api-catalog",
        uri: `${origin}/.well-known/api-catalog`,
        description: "RFC 9727 API catalog (linkset+json)",
        mimeType: "application/linkset+json",
      },
      {
        name: "openapi",
        uri: `${origin}/openapi.json`,
        description: "OpenAPI 3.1 for public HTTP APIs",
        mimeType: "application/json",
      },
    ],

    prompts: [
      {
        name: "find_first_contribution",
        description:
          "Help a beginner find a good first open source issue and contribution plan.",
      },
      {
        name: "gsoc_org_picker",
        description:
          "Help a student shortlist GSoC organizations matching their skills.",
      },
    ],

    links: {
      homepage: origin,
      authMd: `${origin}/auth.md`,
      llmsTxt: `${origin}/llms.txt`,
      apiCatalog: `${origin}/.well-known/api-catalog`,
      openapi: `${origin}/openapi.json`,
      oauthProtectedResource: `${origin}/.well-known/oauth-protected-resource`,
      oauthAuthorizationServer: `${origin}/.well-known/oauth-authorization-server`,
      agentSkills: `${origin}/.well-known/agent-skills/index.json`,
    },

    compliance: {
      privacyPolicy: `${origin}/privacy`,
      terms: `${origin}/terms`,
    },

    _meta: {
      "live.ossium/product": "ossium",
    },
  };
}

/** Compact companion card at /.well-known/mcp.json (older discovery path). */
export function buildMcpJsonCard() {
  const card = buildMcpServerCard();
  return {
    name: card.serverInfo.name,
    description: card.serverInfo.description,
    homepage: card.serverInfo.homepage,
    documentation: card.documentation,
    protocolVersion: card.protocolVersion,
    serverInfo: card.serverInfo,
    transport: card.transport,
    remote: {
      url: card.transport.endpoint,
      transport: "streamable-http",
      authentication: card.authentication,
    },
    capabilities: {
      tools: true,
      resources: true,
      prompts: true,
    },
    authentication: card.authentication,
    tools: card.tools,
  };
}

export const MCP_CARD_CACHE =
  "public, max-age=3600, stale-while-revalidate=86400";
