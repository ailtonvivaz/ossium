# Worker review

The Worker fetch entrypoint is in [`worker.ts`](../worker.ts). Stateful helpers live in `workers/state.ts` and `lib/worker-store.ts`. The current verification command is `pnpm verify:cloudflare`; it runs content generation, type checks, focused tests, lint, a production build, and a Wrangler dry run.

The application no longer dispatches scheduled alert, digest, or premium jobs.
