import { AsyncLocalStorage } from 'node:async_hooks';
import type { DurableObjectNamespace } from '@cloudflare/workers-types';

export type StoreCommand =
  | { op: 'get' | 'ttl' | 'incr'; key: string }
  | { op: 'set'; key: string; value: unknown; ttl?: number; nx?: boolean }
  | { op: 'del'; keys: string[] }
  | { op: 'expire'; key: string; ttl: number }
  | { op: 'window'; key: string; ttl: number }
  | { op: 'release' | 'extend'; key: string; token: string; ttl?: number }
  | { op: 'clearPrefix'; prefix: string };

const scope = new AsyncLocalStorage<{ binding: DurableObjectNamespace; waitUntil?: (promise: Promise<unknown>) => void }>();
export const withWorkerStore = <T>(binding: DurableObjectNamespace, run: () => T, waitUntil?: (promise: Promise<unknown>) => void): T => scope.run({ binding, waitUntil }, run);

async function send(commands: StoreCommand[]): Promise<unknown[]> {
  const namespace = scope.getStore()?.binding;
  if (!namespace) throw new Error('STATE binding unavailable: run through the Workers entrypoint');
  const stub = namespace.get(namespace.idFromName('state-v1'));
  const response = await stub.fetch('https://state.internal/commands', {
    method: 'POST', body: JSON.stringify(commands),
    signal: AbortSignal.timeout(10_000) as unknown as import('@cloudflare/workers-types').AbortSignal,
  });
  if (!response.ok) throw new Error(`Worker state failed (${response.status})`);
  return response.json() as Promise<unknown[]>;
}

function execute(commands: StoreCommand[]): Promise<unknown[]> {
  // Never retry mutations automatically: a lost response may follow a
  // committed increment or lock acquisition.
  const pending = send(commands);
  scope.getStore()?.waitUntil?.(pending.catch(() => {}));
  return pending;
}

export class WorkerStore {
  private command<T>(command: StoreCommand): Promise<T> {
    return execute([command]).then(results => results[0] as T);
  }
  get<T = unknown>(key: string) { return this.command<T | null>({ op: 'get', key }); }
  set(key: string, value: unknown, options: { nx?: boolean; ex?: number } = {}) {
    return this.command<'OK' | null>({ op: 'set', key, value, nx: options.nx, ttl: options.ex });
  }
  setex(key: string, ttl: number, value: unknown) { return this.set(key, value, { ex: ttl }); }
  del(...keys: string[]) { return this.command<number>({ op: 'del', keys }); }
  incr(key: string) { return this.command<number>({ op: 'incr', key }); }
  ttl(key: string) { return this.command<number>({ op: 'ttl', key }); }
  expire(key: string, ttl: number) { return this.command<number>({ op: 'expire', key, ttl }); }
  incrementWindow(key: string, ttl: number) { return this.command<[number, number]>({ op: 'window', key, ttl }); }
  releaseLock(key: string, token: string) { return this.command<number>({ op: 'release', key, token }); }
  extendLock(key: string, token: string, ttl: number) { return this.command<number>({ op: 'extend', key, token, ttl }); }
  clearPrefix(prefix: string) { return this.command<number>({ op: 'clearPrefix', prefix }); }
  pipeline() {
    const commands: StoreCommand[] = [];
    const pipeline = {
      get(key: string) { commands.push({ op: 'get', key }); return pipeline; },
      setex(key: string, ttl: number, value: unknown) { commands.push({ op: 'set', key, ttl, value }); return pipeline; },
      del(...keys: string[]) { commands.push({ op: 'del', keys }); return pipeline; },
      exec: () => execute(commands),
    };
    return pipeline;
  }
}
