import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { selectBuildSettings, assertGeneratedBuild } from './cloudflare-build-config.mjs';
const config = JSON.parse(fs.readFileSync('wrangler.jsonc', 'utf8'));
const selected = selectBuildSettings(config, process.argv[2]);
const env = { ...process.env, ...selected.publicVariables };
if (selected.environment === 'local') delete env.CLOUDFLARE_ENV;
else env.CLOUDFLARE_ENV = selected.environment;
console.log(`Building ${selected.settings.name} (${selected.environment})`);
for (const [script, args] of [['scripts/generate-worker-content.mjs', []], ['node_modules/vite/bin/vite.js', ['build', '--mode', selected.mode]]]) {
  const child = spawnSync(process.execPath, [script, ...args], {
    stdio: 'inherit', env,
  });
  if (child.status !== 0) process.exit(child.status ?? 1);
}
assertGeneratedBuild(JSON.parse(fs.readFileSync('dist/server/wrangler.json', 'utf8')), selected);
console.log(`Verified ${selected.settings.name}: origin, runtime environment and resource bindings match.`);
