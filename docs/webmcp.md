# WebMCP

Expose ossium actions to browser AI agents via the [WebMCP API](https://webmachinelearning.github.io/webmcp/).

## Implementation

| File | Role |
|------|------|
| `components/WebMcpProvider.tsx` | Client component; registers tools on mount |
| `lib/webmcp/tools.ts` | Tool definitions + execute handlers |
| `types/webmcp.d.ts` | TypeScript ambient types |

Mounted in `app/layout.tsx` so tools register on every page load.

## API compatibility

On mount the provider:

1. Resolves `document.modelContext` or `navigator.modelContext`
2. Prefers **`provideContext({ tools })`** when available (atomic set)
3. Otherwise calls **`registerTool()`** for each tool with an **`AbortSignal`** (unregisters on unmount)

## Tools

| Name | Purpose |
|------|---------|
| `navigate_ossium` | Go to home, trending, issues, gsoc, chat, … |
| `get_site_overview` | Product summary + canonical URLs |
| `list_trending_repos` | `GET /api/githubTrending` |
| `search_oss_issues` | `GET /api/oss-issues` or `/api/githubIssues` |
| `list_gsoc_organizations` | `GET /api/gsoc` |
| `list_bounties` | `GET /api/bounties` |
| `list_contributors` | `GET /api/contributors` |
| `get_discovery_links` | Agent discovery well-known URLs |

## Validate

WebMCP is detected by **loading the page in a browser** (not plain curl).

```http
POST https://isitagentready.com/api/scan
{"url":"https://ossium.in"}
```

Expect `checks.discovery.webMcp.status` → `"pass"` after deploy (scanner must execute page JS).

Manual check (Chrome with WebMCP / EPP enabled):

```js
// DevTools on ossium.in
document.modelContext // or navigator.modelContext
```

## Browser support

WebMCP is an early draft (Chrome early preview / WebML CG). On browsers without the API, `WebMcpProvider` no-ops safely.
