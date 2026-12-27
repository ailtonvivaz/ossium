import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://localhost:3000';
const checks = [
  ['/api/health', 200, 'application/json'],
  ['/openapi.json', 200, 'json'],
  ['/auth.md', 200, 'text/markdown'],
  ['/.well-known/agent-skills/index.json', 200, 'json'],
  ['/api/cron/sync-github', 401, 'json'],
];
let failed = 0;
for (const [path, status, contentType] of checks) {
  try {
    const res = await fetch(new URL(path, base), { signal: AbortSignal.timeout(45_000) });
    assert.equal(res.status, status, `${path} status`);
    assert.ok(res.headers.get('content-type')?.includes(contentType), `${path} content-type`);
    if (path === '/api/health') assert.equal((await res.json()).status, 'ok');
    else await res.arrayBuffer();
    console.log(`PASS ${path} ${status}`);
  } catch (error) { failed++; console.error(`FAIL ${path}: ${error.message}`); }
}
if (failed) process.exitCode = 1;
