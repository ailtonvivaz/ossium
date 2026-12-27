# RFC 9727 API catalog

## Endpoint

```http
GET /.well-known/api-catalog
Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"
```

Response body shape (RFC 9264 linkset):

```json
{
  "linkset": [
    {
      "anchor": "https://ossium.in/api/githubTrending",
      "service-desc": [
        {
          "href": "https://ossium.in/openapi.json",
          "type": "application/vnd.oai.openapi+json"
        }
      ],
      "service-doc": [
        { "href": "https://ossium.in/home/trending", "type": "text/html" }
      ],
      "status": [
        { "href": "https://ossium.in/api/health", "type": "application/json" }
      ]
    }
  ]
}
```

## Related discovery URLs

| URL | Role |
|-----|------|
| `/.well-known/api-catalog` | Catalog (linkset+json) |
| `/openapi.json` | `service-desc` OpenAPI 3.1 |
| `/api/health` | `status` health JSON |
| `/about` | Human `service-doc` |

Homepage `Link` headers also advertise `rel="api-catalog"`, `service-desc`, and `status`.

## Implementation

- Catalog builder: `lib/api-catalog.ts`
- Route: `app/.well-known/api-catalog/route.ts`
- OpenAPI: `app/openapi.json/route.ts`
- Health: `app/api/health/route.ts`

Well-known and health paths are excluded from Redis rate limiting so scanners always get HTTP 200.

## Validate

```bash
curl -sI https://ossium.in/.well-known/api-catalog
curl -s https://ossium.in/.well-known/api-catalog | head -c 500
curl -s https://ossium.in/openapi.json | head -c 200
curl -s https://ossium.in/api/health
```

```http
POST https://isitagentready.com/api/scan
{"url":"https://ossium.in"}
```

Expect `checks.discovery.apiCatalog.status` → `"pass"` after deploy.
