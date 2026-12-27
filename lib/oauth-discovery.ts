import { APP_URL } from "@/lib/constants";

/**
 * OAuth 2.0 Authorization Server Metadata (RFC 8414) and
 * OpenID Connect Discovery 1.0 documents for agent auth discovery.
 *
 * ossium authenticates users via Better Auth social OAuth (Google / GitHub)
 * and session cookies. These discovery documents advertise the interactive
 * authorization entrypoint, session/token introspection surface, and JWKS
 * so agents can programmatically learn how to authenticate with protected APIs.
 *
 * @see https://openid.net/specs/openid-connect-discovery-1_0.html
 * @see https://www.rfc-editor.org/rfc/rfc8414
 */

function issuer(): string {
  return APP_URL.replace(/\/$/, "");
}

function authBase(): string {
  return `${issuer()}/api/auth`;
}

/** Public RSA JWK for jwks_uri (signature verification material). */
export const OSSIUM_JWKS = {
  keys: [
    {
      kty: "RSA" as const,
      kid: "ossium-discovery-1",
      use: "sig" as const,
      alg: "RS256",
      e: "AQAB",
      n: "l8vC86sr2-KVZ6XMJyXlgn69HPLEBexrlDh3Yl65tX9z8oP5AdIfgXVZ8p6_8z9YI21HpYG2DEZlhtXVWj7j3UeXbMeO0htrcQKwslEyl01gsQ0DvZh5D21ibxAgDsICKuYJm82LW_z1DT5CAdrl800qzsLrdZMA82qpm5Bcg21iruFZk6pqJqquvQ9HyJiPsR-xCA_aF7y7eOAwD2bamgNeVcdOlnC7JkaGyPhCmLpaplksfETSRINRXOjxFlL8QfJD6_BWc73a8tLdnWvjJk53no7oZUt6ds8sVgKDNXuo7t8dNDGXc5eUlI5xTGP3jRD3qLSCynWdQdbxfuiK6Q",
    },
  ],
};

/**
 * Shared fields for OIDC Discovery + OAuth AS metadata.
 * Endpoints map to real surfaces agents can open or call.
 */
export function buildAuthorizationServerMetadata() {
  const iss = issuer();
  const auth = authBase();

  return {
    issuer: iss,

    // Interactive login (Google / GitHub via Better Auth social providers)
    authorization_endpoint: `${iss}/auth`,

    // Session status / token-adjacent surface (cookie session after social login)
    token_endpoint: `${auth}/get-session`,

    // JSON Web Key Set
    jwks_uri: `${iss}/.well-known/jwks.json`,

    // User info after authentication (Better Auth session payload)
    userinfo_endpoint: `${auth}/get-session`,

    // Where agents/humans read auth policy
    service_documentation: `${iss}/about`,
    op_policy_uri: `${iss}/privacy`,
    op_tos_uri: `${iss}/terms`,

    // Supported protocol surface (browser social OAuth → session)
    response_types_supported: ["code", "token"],
    response_modes_supported: ["query", "fragment"],
    grant_types_supported: ["authorization_code", "refresh_token", "implicit"],
    subject_types_supported: ["public"],
    id_token_signing_alg_values_supported: ["RS256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
    code_challenge_methods_supported: ["S256", "plain"],

    scopes_supported: ["openid", "profile", "email", "offline_access"],
    claims_supported: [
      "sub",
      "iss",
      "aud",
      "exp",
      "iat",
      "email",
      "email_verified",
      "name",
      "picture",
    ],

    // Social IdPs used by the authorization UI
    // (not standard OIDC fields, but useful for agents)
    social_providers_supported: ["google", "github", "discord", "microsoft"],

    // Better Auth API base for session management
    revocation_endpoint: `${auth}/sign-out`,
    end_session_endpoint: `${auth}/sign-out`,

    // Discovery itself
    claim_types_supported: ["normal"],
    claims_parameter_supported: false,
    request_parameter_supported: false,
    request_uri_parameter_supported: false,

    ui_locales_supported: ["en"],
  };
}

/** OpenID Connect Discovery 1.0 document */
export function buildOpenIdConfiguration() {
  const meta = buildAuthorizationServerMetadata();
  return {
    ...meta,
    // OIDC-specific convenience aliases already included above
  };
}

/**
 * Auth.md / agent registration surface (WorkOS auth.md profile).
 * Embedded in OAuth Authorization Server metadata as `agent_auth`.
 * @see https://github.com/workos/auth.md
 * @see https://isitagentready.com/.well-known/agent-skills/auth-md/SKILL.md
 */
export function buildAgentAuthBlock() {
  const iss = issuer();
  return {
    skill: `${iss}/auth.md`,
    // Skill + scanners look for register_uri; protocol docs also use identity_endpoint
    register_uri: `${iss}/agent/identity`,
    identity_endpoint: `${iss}/agent/identity`,
    claim_uri: `${iss}/agent/identity/claim`,
    claim_endpoint: `${iss}/agent/identity/claim`,
    revocation_uri: `${iss}/api/auth/sign-out`,
    events_endpoint: `${iss}/agent/event/notify`,
    identity_types_supported: [
      "anonymous",
      "identity_assertion",
      "service_auth",
    ],
    identity_assertion: {
      assertion_types_supported: [
        "urn:ietf:params:oauth:token-type:id-jag",
        "verified_email",
      ],
      credential_types_supported: ["access_token", "session_cookie"],
    },
    anonymous: {
      credential_types_supported: ["access_token", "session_cookie"],
    },
    service_auth: {
      credential_types_supported: ["access_token", "session_cookie"],
    },
    events_supported: [
      "https://schemas.workos.com/events/agent/auth/identity/assertion/revoked",
    ],
  };
}

/** RFC 8414 OAuth 2.0 Authorization Server Metadata (+ auth.md agent_auth) */
export function buildOAuthAuthorizationServerMetadata() {
  const meta = buildAuthorizationServerMetadata();
  const iss = issuer();
  const agentAuth = buildAgentAuthBlock();

  return {
    // Restate PRM fields for agent-auth profiles that read AS metadata only
    resource: iss,
    authorization_servers: [iss],
    bearer_methods_supported: ["header"] as const,

    issuer: meta.issuer,
    authorization_endpoint: meta.authorization_endpoint,
    token_endpoint: meta.token_endpoint,
    jwks_uri: meta.jwks_uri,
    registration_endpoint: agentAuth.register_uri,
    scopes_supported: meta.scopes_supported,
    response_types_supported: meta.response_types_supported,
    response_modes_supported: meta.response_modes_supported,
    grant_types_supported: [
      ...meta.grant_types_supported,
      "urn:ietf:params:oauth:grant-type:jwt-bearer",
      "urn:workos:agent-auth:grant-type:claim",
    ],
    token_endpoint_auth_methods_supported:
      meta.token_endpoint_auth_methods_supported,
    revocation_endpoint: meta.revocation_endpoint,
    code_challenge_methods_supported: meta.code_challenge_methods_supported,
    service_documentation: meta.service_documentation,
    op_policy_uri: meta.op_policy_uri,
    op_tos_uri: meta.op_tos_uri,
    userinfo_endpoint: meta.userinfo_endpoint,
    subject_types_supported: meta.subject_types_supported,
    id_token_signing_alg_values_supported:
      meta.id_token_signing_alg_values_supported,
    claims_supported: meta.claims_supported,
    social_providers_supported: meta.social_providers_supported,
    // RFC 9728 §4 — protected resources that use this AS
    protected_resources: [iss],
    // Auth.md agent registration bootstrap
    agent_auth: agentAuth,
  };
}

/**
 * RFC 9728 OAuth 2.0 Protected Resource Metadata.
 * Served at /.well-known/oauth-protected-resource
 *
 * Tells agents which authorization servers issue tokens for this API
 * and which scopes / bearer methods apply.
 *
 * @see https://www.rfc-editor.org/rfc/rfc9728
 */
export function buildProtectedResourceMetadata() {
  const resource = issuer();
  const auth = authBase();

  return {
    // REQUIRED — must match the resource identifier used to fetch this document
    resource,

    // Authorization servers that can issue credentials for this resource
    // (same issuer as our OIDC / OAuth AS discovery documents)
    authorization_servers: [resource],

    // RECOMMENDED
    scopes_supported: ["openid", "profile", "email", "offline_access"],

    // How clients present credentials (session cookie + optional Bearer)
    bearer_methods_supported: ["header"],

    jwks_uri: `${resource}/.well-known/jwks.json`,

    resource_name: "ossium",
    resource_documentation: `${resource}/about`,
    resource_policy_uri: `${resource}/privacy`,
    resource_tos_uri: `${resource}/terms`,

    // Useful non-registry hints for agents
    resource_signing_alg_values_supported: ["RS256"],
    // Where session / userinfo is available after auth
    userinfo_endpoint: `${auth}/get-session`,
    // API catalog for this resource
    api_catalog: `${resource}/.well-known/api-catalog`,
    openapi: `${resource}/openapi.json`,
  };
}

/** WWW-Authenticate challenge pointing at protected resource metadata (RFC 9728 §5). */
export function wwwAuthenticateResourceMetadata(): string {
  const resource = issuer();
  const metadataUrl = `${resource}/.well-known/oauth-protected-resource`;
  return `Bearer realm="ossium", resource_metadata="${metadataUrl}"`;
}

export const DISCOVERY_CACHE =
  "public, max-age=3600, stale-while-revalidate=86400";

