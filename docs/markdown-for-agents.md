# Markdown for Agents

Agents can request `Accept: text/markdown` and receive a markdown body instead of HTML.

## Origin behavior (implemented)

1. **Middleware** (`middleware.ts`) inspects `Accept`.
2. When markdown is preferred over HTML for a document path, the request is **rewritten** to `/.well-known/markdown?path=<original>`.
3. The route returns:
   - `Content-Type: text/markdown; charset=utf-8`
   - `x-markdown-tokens: <estimate>`
   - `x-original-tokens: <rough HTML-equivalent estimate>`
   - `Vary: Accept`
4. Browsers that only send `text/html` still get normal HTML.

### Examples

```bash
# Homepage as markdown
curl -s https://ossium.in/ -H "Accept: text/markdown" | head

# About page as markdown (curated page spec)
curl -s https://ossium.in/about \
  -H "Accept: text/markdown" | head -40

# Headers
curl -sI https://ossium.in/ -H "Accept: text/markdown" | grep -iE 'content-type|x-markdown|vary'
```

Expected:

```http
Content-Type: text/markdown; charset=utf-8
x-markdown-tokens: …
Vary: Accept
```

### Coverage

| Path | Markdown source |
|------|-----------------|
| `/` | `public/llms.txt` + YAML frontmatter |
| `/about`, `/contact`, … | Curated page specs |
| `/home/*` | Structured link map + pointer to llms.txt |
| Other document paths | Fallback with canonical links |

APIs, static assets, and existing machine files (`llms.txt`, JSON well-knowns) are **not** rewritten.

The ossium blog now lives at **https://blog.ossium.in/** — its articles are served from that domain, not from `/blog` on ossium.in.

## Optional: Cloudflare edge conversion

On **Pro / Business / Enterprise**, you can also enable [Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/) in **AI Crawl Control** (or `PATCH /zones/{id}/settings/content_converter` with `{"value":"on"}`). That converts HTML→Markdown at the edge for any page.

Origin negotiation remains useful so:

- Local/dev and non-Pro setups still pass agent scanners
- Blog posts serve true source markdown (not a lossy HTML reverse-conversion)

## Validation

```http
POST https://isitagentready.com/api/scan
Content-Type: application/json

{"url": "https://ossium.in"}
```

Expect `checks.contentAccessibility.markdownNegotiation.status` → `"pass"`.
