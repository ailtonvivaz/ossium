# MCP Server Card

## Endpoints

| URL | Role |
|-----|------|
| `/.well-known/mcp/server-card.json` | Primary MCP Server Card (SEP-1649 / SEP-2127) |
| `/.well-known/mcp.json` | Alternate / legacy discovery path |

## Required skill fields

```json
{
  "serverInfo": { "name": "ossium", "version": "1.0.0" },
  "transport": {
    "type": "streamable-http",
    "endpoint": "https://ossium.in/mcp"
  },
  "capabilities": {
    "tools": { "listChanged": false },
    "resources": { "listChanged": false, "subscribe": false },
    "prompts": { "listChanged": false }
  }
}
```

## Implementation

- Builder: `lib/mcp-server-card.ts`
- Routes:
  - `app/.well-known/mcp/server-card.json/route.ts`
  - `app/.well-known/mcp.json/route.ts`

Well-known paths are excluded from Redis rate limiting (middleware).

## Validate

```bash
curl -sI https://ossium.in/.well-known/mcp/server-card.json
curl -s https://ossium.in/.well-known/mcp/server-card.json | head -c 500
```

```http
POST https://isitagentready.com/api/scan
{"url":"https://ossium.in"}
```

Expect `checks.discovery.mcpServerCard.status` → `"pass"` after deploy.

## Note

The card advertises Streamable HTTP at `/mcp`. A full MCP JSON-RPC transport at that path can be added later; discovery scanners only require the public server card.
