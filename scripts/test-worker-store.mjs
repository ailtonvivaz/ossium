import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Use the exact emulator/bundler installed by our pinned Wrangler version.
const require = createRequire(import.meta.url);
const wranglerRequire = createRequire(require.resolve('wrangler/package.json'));
const { Miniflare, convertV4MiniflareOptions } = wranglerRequire('miniflare');
const { build } = wranglerRequire('esbuild');
const built = await build({
  stdin: { contents: `
    import { OssiumState } from './workers/state';
    export class TestState extends OssiumState {
      async inspectCleanup() {
        await this.alarm();
        return {expired: this.ctx.storage.sql.exec('SELECT COUNT(*) AS n FROM entries WHERE expires <= ?', Date.now()).one().n,
          nextAlarm: await this.ctx.storage.getAlarm(), now: Date.now()};
      }
    }
    import { WorkerStore, withWorkerStore } from './lib/worker-store';
    export default { async fetch(request, env) {
      if (new URL(request.url).pathname === '/cleanup') {
        return Response.json(await env.STATE.get(env.STATE.idFromName('state-v1')).inspectCleanup());
      }
      if (new URL(request.url).pathname === '/client') return withWorkerStore(env.STATE, async () => {
        const store = new WorkerStore();
        await store.setex('client:value', 60, {nested: [1,2]});
        const pipeline = store.pipeline().get('client:value').get('client:missing');
        return Response.json(await pipeline.exec());
      });
      return env.STATE.get(env.STATE.idFromName('state-v1')).fetch(request);
    }};`, resolveDir: process.cwd(), sourcefile: 'state-test.ts', loader: 'ts' },
  bundle: true, write: false, format: 'esm', platform: 'neutral',
  external: ['cloudflare:workers', 'node:*'],
});
const persist = await mkdtemp(join(tmpdir(), 'ossium-state-'));
const options = convertV4MiniflareOptions({
  name: 'ossium-store-test',
  modules: true, script: built.outputFiles[0].text,
  compatibilityDate: '2026-11-24', compatibilityFlags: ['nodejs_compat'],
  durableObjects: { STATE: { className: 'TestState', useSQLite: true } },
  durableObjectsPersist: persist,
});
options.resourcePersistencePath = persist;
let mf = new Miniflare(options);
const commands = async commands => {
  const response = await mf.dispatchFetch('https://test/commands', {method: 'POST', body: JSON.stringify(commands)});
  assert.equal(response.status, 200);
  return response.json();
};
try {
  assert.deepEqual(await (await mf.dispatchFetch('https://test/client')).json(), [{nested:[1,2]}, null]);
  const locks = await Promise.all(Array.from({length:20}, (_,i) => commands([{op:'set',key:'lease',value:`owner-${i}`,nx:true,ttl:60}])));
  assert.equal(locks.filter(([result]) => result === 'OK').length, 1);
  assert.deepEqual(await commands([{op:'release',key:'lease',token:'wrong'},{op:'extend',key:'lease',token:'wrong',ttl:600}]), [0,0]);
  const [owner] = await commands([{op:'get',key:'lease'}]);
  assert.deepEqual(await commands([{op:'extend',key:'lease',token:owner,ttl:120},{op:'ttl',key:'lease'},{op:'release',key:'lease',token:owner}]), [1,120,1]);
  const windows = await Promise.all(Array.from({length:30}, () => commands([{op:'window',key:'limit',ttl:60}])));
  assert.deepEqual(windows.map(([result])=>result[0]).sort((a,b)=>a-b), Array.from({length:30},(_,i)=>i+1));
  await commands([{op:'set',key:'expires',value:'old',ttl:0.01}]);
  await new Promise(resolve=>setTimeout(resolve,40));
  assert.deepEqual(await commands([{op:'get',key:'expires'},{op:'ttl',key:'expires'},{op:'set',key:'expires',value:'new',nx:true,ttl:60}]), [null,-2,'OK']);
  await commands(Array.from({length:250},(_,i)=>({op:'set',key:`prefix:${i}`,value:i,ttl:60})));
  assert.deepEqual(await commands([{op:'clearPrefix',prefix:'prefix:'}]), [250]);
  assert.deepEqual(await commands([{op:'get',key:'prefix:249'},{op:'get',key:'client:value'}]), [null,{nested:[1,2]}]);
  for (const prefix of ['unicode:😀', 'unicode:\ud7ff', 'unicode:\u{10ffff}']) {
    await commands([{op:'set',key:prefix+'one',value:1},{op:'set',key:prefix+'two',value:2},
      {op:'set',key:'unicode:unrelated',value:3}]);
    assert.deepEqual(await commands([{op:'clearPrefix',prefix}]), [2]);
    assert.deepEqual(await commands([{op:'get',key:'unicode:unrelated'}]), [3]);
  }
  const invalid = await mf.dispatchFetch('https://test/commands', {method:'POST',body:JSON.stringify([
    {op:'set',key:'rollback',value:'must-not-commit'},{op:'set',key:'not-a-counter',value:'text'},
    {op:'incr',key:'not-a-counter'},
  ])});
  assert.equal(invalid.status,500);
  assert.deepEqual(await commands([{op:'get',key:'rollback'}]),[null]);
  for (let page=0;page<3;page++) await commands(Array.from({length:800},(_,i)=>({op:'set',key:`expired:${page}:${i}`,value:i,ttl:-1})));
  const cleanup = await (await mf.dispatchFetch('https://test/cleanup')).json();
  assert.equal(cleanup.expired,1400);
  assert.ok(cleanup.nextAlarm-cleanup.now<=2000,'expired backlog must be scheduled promptly');
  assert.equal((await (await mf.dispatchFetch('https://test/cleanup')).json()).expired,400);
  assert.equal((await (await mf.dispatchFetch('https://test/cleanup')).json()).expired,0);
  // Restart isolates to prove values survive eviction/deployment.
  await mf.dispose();
  mf = new Miniflare(options);
  assert.deepEqual(await commands([{op:'get',key:'client:value'}]), [{nested:[1,2]}]);
  console.log('PASS: Workers runtime JSON/pipelines, concurrent counters/locks, owner checks, TTL, Unicode prefix clearing, batch rollback, bounded alarm cleanup and persistence');
} finally {
  await mf.dispose();
  assert.ok(persist.startsWith(join(tmpdir(), 'ossium-state-')),'cleanup target must stay in the generated test directory');
  await rm(persist, {recursive:true,force:true});
}
