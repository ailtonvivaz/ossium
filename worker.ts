import app from 'vinext/server/fetch-handler';
import { withDatabaseConnection } from './lib/db';
import { withWorkerStore } from './lib/worker-store';
import type { ExecutionContext } from '@cloudflare/workers-types';
export { OssiumState } from './workers/state';

export default {
  fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext) {
    return withWorkerStore(env.STATE, () => withDatabaseConnection(env.HYPERDRIVE.connectionString, () => app.fetch(request, env, ctx)), ctx.waitUntil.bind(ctx));
  },
};
