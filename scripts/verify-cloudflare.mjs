import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
fs.mkdirSync('test-results/cloudflare', { recursive: true });
const checks = [
  ['content', 'scripts/generate-worker-content.mjs'],
  ['build-config', 'scripts/test-cloudflare-build-config.mjs'],
  ['types', 'node_modules/typescript-compiler/bin/tsc', '--noEmit', '--pretty', 'false'],
  ['markdown', 'node_modules/tsx/dist/cli.mjs', 'scripts/test-markdown-negotiation.ts'],
  ['skills', 'node_modules/tsx/dist/cli.mjs', 'scripts/test-agent-skills.ts'],
  ['worker-data', 'node_modules/tsx/dist/cli.mjs', 'scripts/test-worker-data.ts'],
  ['worker-store', 'scripts/test-worker-store.mjs'],
  ['lint', 'node_modules/eslint/bin/eslint.js', '.', '--format', 'json', '--output-file', 'test-results/cloudflare/eslint.json'],
  ['build', 'scripts/cloudflare-build.mjs', 'production'],
  ['bundle', 'node_modules/wrangler/bin/wrangler.js', 'deploy', '--dry-run', '--config', 'dist/server/wrangler.json'],
];
let failed = false;
const results = [];
for (const [name, ...args] of checks) {
  console.log(`Checking ${name}...`);
  const started = Date.now();
  const output = fs.openSync(`test-results/cloudflare/${name}.log`, 'w');
  const child = spawnSync(process.execPath, args, { stdio: ['ignore', output, output] });
  fs.closeSync(output);
  results.push({ check: name, status: child.status, durationSeconds: (Date.now() - started) / 1000 });
  console.log(`${name}: ${child.status === 0 ? 'PASS' : 'FAIL'} (${results.at(-1).durationSeconds}s)`);
  if (child.status !== 0) failed = true;
}
fs.writeFileSync('test-results/cloudflare/results.json', JSON.stringify(results, null, 2));
process.exitCode = failed ? 1 : 0;
