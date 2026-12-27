import { spawnSync } from 'node:child_process';
import { readEnv } from './cloudflare-env.mjs';

const [mode, ...args] = process.argv.slice(2);
if (!['dev', 'preview'].includes(mode)) throw new Error('Use dev or preview');
const local = readEnv('.dev.vars');
const key = 'CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE';
const env = { ...process.env };
if (!env[key] && local[key]) env[key] = local[key];
if (mode === 'dev') {
  const generated = spawnSync(process.execPath, ['scripts/generate-worker-content.mjs'], { stdio: 'inherit', env });
  if (generated.status !== 0) process.exit(generated.status ?? 1);
}
const child = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', mode, ...args], { stdio: 'inherit', env });
process.exitCode = child.status ?? 1;
