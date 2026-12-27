import { DurableObject } from 'cloudflare:workers';
import type { DurableObjectState, Request as WorkerRequest } from '@cloudflare/workers-types';
import type { StoreCommand } from '../lib/worker-store';
const WorkerResponse = globalThis.Response as unknown as typeof import('@cloudflare/workers-types').Response;

// Private binding only. Synchronous SQL + transactionSync makes each batch
// atomic, including fixed-window counters and ownership-checked leases.
export class OssiumState extends DurableObject<CloudflareEnv> {
  constructor(ctx: DurableObjectState, env: CloudflareEnv) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS entries (key TEXT PRIMARY KEY, value TEXT NOT NULL, expires INTEGER)');
    ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS entries_expiry ON entries(expires)');
  }

  private command(command: StoreCommand): unknown {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    if (command.op === 'clearPrefix') {
      if (!command.prefix) throw new Error('Prefix required');
      // BINARY collation orders valid Unicode strings by code point. Compute
      // the next prefix so SQLite can use its key index, including emoji keys.
      const points = Array.from(command.prefix, char => char.codePointAt(0)!);
      while (points.at(-1) === 0x10ffff) points.pop();
      const next = points[points.length - 1] + 1;
      const end = points.length ? String.fromCodePoint(...points.slice(0, -1), next === 0xd800 ? 0xe000 : next) : null;
      return end === null
        ? sql.exec('DELETE FROM entries WHERE key >= ?', command.prefix).rowsWritten
        : sql.exec('DELETE FROM entries WHERE key >= ? AND key < ?', command.prefix, end).rowsWritten;
    }
    if (command.op === 'del') {
      let deleted = 0;
      for (const key of command.keys) deleted += sql.exec('DELETE FROM entries WHERE key = ? AND (expires IS NULL OR expires > ?) RETURNING key', key, now).toArray().length;
      return deleted;
    }
    const { key } = command;
    const row = sql.exec<{value: string; expires: number | null}>('SELECT value, expires FROM entries WHERE key = ? AND (expires IS NULL OR expires > ?)', key, now).toArray()[0];
    const write = (value: unknown, expires: number | null) => {
      sql.exec('INSERT INTO entries(key,value,expires) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,expires=excluded.expires', key, JSON.stringify(value), expires);
    };
    switch (command.op) {
      case 'get': return row ? JSON.parse(row.value) : null;
      case 'ttl': return !row ? -2 : row.expires === null ? -1 : Math.max(0, Math.ceil((row.expires - now) / 1000));
      case 'set':
        if (command.nx && row) return null;
        write(command.value, command.ttl === undefined ? null : now + command.ttl * 1000);
        return 'OK';
      case 'incr':
      case 'window': {
        const old: unknown = row ? JSON.parse(row.value) : 0;
        if (typeof old !== 'number' || !Number.isSafeInteger(old)) throw new Error('Counter is not an integer');
        const value = old + 1;
        const expires = row?.expires ?? (command.op === 'window' ? now + command.ttl * 1000 : null);
        write(value, expires);
        return command.op === 'window' ? [value, Math.max(0, Math.ceil(((expires ?? now) - now) / 1000))] : value;
      }
      case 'expire':
        if (!row) return 0;
        sql.exec('UPDATE entries SET expires = ? WHERE key = ?', now + command.ttl * 1000, key);
        return 1;
      case 'release':
      case 'extend':
        if (!row || JSON.parse(row.value) !== command.token) return 0;
        if (command.op === 'release') sql.exec('DELETE FROM entries WHERE key = ?', key);
        else sql.exec('UPDATE entries SET expires = ? WHERE key = ?', now + (command.ttl ?? 600) * 1000, key);
        return 1;
    }
  }

  async fetch(request: WorkerRequest): Promise<import('@cloudflare/workers-types').Response> {
    try {
      const commands = await request.json<StoreCommand[]>();
      if (!Array.isArray(commands) || commands.length > 1000) return new WorkerResponse('Invalid batch', { status: 400 });
      const results = this.ctx.storage.transactionSync(() => commands.map(command => this.command(command)));
      if (commands.some(c => !['get', 'ttl'].includes(c.op)) && await this.ctx.storage.getAlarm() === null) {
        await this.ctx.storage.setAlarm(Date.now() + 3_600_000);
      }
      return WorkerResponse.json(results);
    } catch (error) {
      console.error('state.command-failed', String(error));
      return new WorkerResponse('State operation failed', { status: 500 });
    }
  }

  async alarm() {
    const sql = this.ctx.storage.sql;
    sql.exec('DELETE FROM entries WHERE key IN (SELECT key FROM entries WHERE expires <= ? LIMIT 1000)', Date.now());
    const next = sql.exec<{ expires: number }>('SELECT expires FROM entries WHERE expires IS NOT NULL ORDER BY expires LIMIT 1').toArray()[0];
    if (next) {
      // Drain a backlog promptly in bounded batches, rather than allowing
      // expired rows to accumulate at more than 1,000 writes per hour.
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 1000, next.expires));
    }
  }
}
