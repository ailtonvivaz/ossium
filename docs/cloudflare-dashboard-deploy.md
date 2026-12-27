# Cloudflare deployment

Use Node 22.12+ and pnpm 11.25+. Install with `pnpm install --frozen-lockfile`.

`pnpm build:preview` selects the preview Worker configuration. `pnpm build:production` selects production. The `deploy:preview` and `deploy` scripts in `package.json` build and deploy the matching environment with Wrangler. `pnpm build:local` is for local verification and must not be deployed.

Before deployment, configure the target Cloudflare account's KV, Images, Hyperdrive, and Durable Object resources in `wrangler.jsonc`. Put server credentials in Worker secrets for that environment. Public `NEXT_PUBLIC_*` values are compiled into the build. Confirm `NEXT_PUBLIC_APP_URL` and OAuth provider callback URLs match the target origin.

Run `pnpm verify:cloudflare` and the [smoke checklist](cloudflare-smoke-checklist.md). Review database migrations separately before applying them. A deployment does not migrate the schema automatically.
