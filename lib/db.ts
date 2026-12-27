import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './db/schema';
import { AsyncLocalStorage } from 'node:async_hooks';
import { ConnectionBudget } from './connection-budget';

const connection = new AsyncLocalStorage<{ url: string; budget: ConnectionBudget }>();
export const withDatabaseConnection = <T>(url: string, run: () => T): T => connection.run({ url, budget: new ConnectionBudget() }, run);

function createPool() {
  const connectionString = connection.getStore()?.url || process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Configure HYPERDRIVE or local DATABASE_URL');
  return new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 0 });
}

// Only the facade is shared. Each query or transaction owns its local socket;
// Hyperdrive pools upstream connections. No I/O crosses Worker invocations.
const transport = new Proxy(new Pool({ max: 1 }), {
  get(target, key) {
    if (key === 'query') return async (...args: unknown[]) => {
      const releaseSlot = await connection.getStore()?.budget.acquire();
      const pool = createPool();
      try { return await Reflect.apply(pool.query, pool, args); }
      finally { try { await pool.end(); } finally { releaseSlot?.(); } }
    };
    if (key === 'connect') return async () => {
      const releaseSlot = await connection.getStore()?.budget.acquire();
      const pool = createPool();
      try {
        const client = await pool.connect();
        const release = client.release.bind(client);
        let released = false;
        client.release = () => {
          if (released) return;
          released = true;
          // Destroy the request-local socket immediately; no idle client or
          // unhandled pool shutdown can outlive the transaction invocation.
          release(true);
          releaseSlot?.();
          void pool.end().catch(error => console.error('db.pool-close-failed', String(error)));
        };
        return client;
      } catch (error) {
        try { await pool.end(); } finally { releaseSlot?.(); }
        throw error;
      }
    };
    return Reflect.get(target, key);
  },
});
export const db = drizzle(transport, { schema });
