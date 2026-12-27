# OAuth / OIDC discovery

Agent scanners look for OAuth 2.0 / OpenID Connect discovery so they know how
to authenticate against protected APIs.

## Endpoints

| URL | Spec |
|-----|------|
| `/.well-known/openid-configuration` | [OIDC Discovery 1.0](https://openid.net/specs/openid-connect-discovery-1_0.html) |
| `/.well-known/oauth-authorization-server` | [RFC 8414](https://www.rfc-editor.org/rfc/rfc8414) |
| `/.well-known/oauth-protected-resource` | [RFC 9728](https://www.rfc-editor.org/rfc/rfc9728) |
| `/.well-known/jwks.json` | JWKS (`jwks_uri`) |
| `/auth.md` | [Auth.md](https://github.com/workos/auth.md) agent registration skill |

### Authorization server (OIDC / RFC 8414)

Required fields: `issuer`, `authorization_endpoint`, `token_endpoint`,
`jwks_uri`, `grant_types_supported`, `response_types_supported`.

Also includes `protected_resources` (RFC 9728 §4) listing this site as a resource.

### Protected resource (RFC 9728)

```json
{
  "resource": "https://ossium.in",
  "authorization_servers": ["https://ossium.in"],
  "scopes_supported": ["openid", "profile", "email", "offline_access"],
  "bearer_methods_supported": ["header"],
  "jwks_uri": "https://ossium.in/.well-known/jwks.json",
  "resource_name": "ossium",
  "resource_documentation": "https://ossium.in/about"
}
```

`resource` must equal the resource identifier used to build the well-known URL
(here the site origin).

## How auth works on ossium

1. **Interactive sign-in:** `authorization_endpoint` → `/auth`  
   Users complete Google or GitHub OAuth via Better Auth social providers.
2. **Session:** Better Auth sets an HTTP-only session cookie  
   (`better-auth.session_token`). Protected `/api/*` routes use that session.
3. **Session probe:** `token_endpoint` / `userinfo_endpoint` →  
   `/api/auth/get-session` (returns the current session JSON when authenticated).
4. **Sign-out:** `end_session_endpoint` / `revocation_endpoint` →  
   `/api/auth/sign-out`.

Many listing APIs remain public without login (see `openapi.json` / API catalog).

## Implementation

- Metadata builder: `lib/oauth-discovery.ts`
- Routes under `app/.well-known/{openid-configuration,oauth-authorization-server,jwks.json}/`

## Validate

```bash
curl -s https://ossium.in/.well-known/openid-configuration | head -c 400
curl -s https://ossium.in/.well-known/oauth-authorization-server | head -c 400
curl -s https://ossium.in/.well-known/oauth-protected-resource | head -c 400
curl -s https://ossium.in/.well-known/jwks.json
```

```http
POST https://isitagentready.com/api/scan
{"url":"https://ossium.in"}
```

Expect after deploy:

- `checks.discovery.oauthDiscovery.status` → `"pass"`
- `checks.discovery.oauthProtectedResource.status` → `"pass"`
- `checks.discovery.authMd.status` → `"pass"` (or equivalent `authMd` check)

### Auth.md (`agent_auth` on AS metadata)

```json
{
  "agent_auth": {
    "skill": "https://ossium.in/auth.md",
    "register_uri": "https://ossium.in/agent/identity",
    "identity_types_supported": ["anonymous", "identity_assertion", "service_auth"],
    "identity_assertion": {
      "assertion_types_supported": [
        "urn:ietf:params:oauth:token-type:id-jag",
        "verified_email"
      ],
      "credential_types_supported": ["access_token", "session_cookie"]
    },
    "claim_uri": "https://ossium.in/agent/identity/claim",
    "revocation_uri": "https://ossium.in/api/auth/sign-out"
  }
}
```
