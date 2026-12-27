# Cloudflare architecture notes

The current application runs on Cloudflare Workers via vinext. It uses Hyperdrive for PostgreSQL, a Durable Object for shared state, KV for caching, and Images for image transformations. See [`wrangler.jsonc`](../wrangler.jsonc) for bindings and [`README.md`](../README.md) for local setup.

Earlier architecture and migration notes are no longer applicable to this free-only release. Verify target account resources and secrets before deployment.
