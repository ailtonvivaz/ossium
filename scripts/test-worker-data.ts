import assert from 'node:assert/strict';
import { planFeedPage, buildFeedFromSlots } from '../lib/repo-feed';
import { filesCache } from '../lib/repo-analyzer/server-cache';
import { fetchImportantFiles, fetchRepoTree } from '../lib/repo-analyzer/github';
import { MAX_TREE_ITEMS } from '../lib/repo-analyzer/constants';

// Ad removal must preserve contiguous repository pagination without duplicates.
const first = planFeedPage(1, 20, 21);
const last = planFeedPage(2, 20, 21);
assert.equal(first.repoCount, 20);
assert.equal(last.repoOffset, 20);
assert.equal(last.repoCount, 1);
assert.deepEqual([...first.slots, ...last.slots].map(s => s.globalIndex), Array.from({ length: 21 }, (_, i) => i));
assert.equal(planFeedPage(1, 20, 0).repoCount, 0);
assert.equal(planFeedPage(9, 20, 21).repoCount, 0);
assert.deepEqual(buildFeedFromSlots(last.slots, [{ repoLink: 'owner/repo' }], 20), [{ key: 'owner/repo', repo: { repoLink: 'owner/repo' } }]);

// Large repository content must not accumulate beyond the Worker cache budget.
filesCache.clear();
filesCache.set('first', { source: 'x'.repeat(1_200_000) });
filesCache.set('second', { source: 'y'.repeat(1_200_000) });
assert.equal(filesCache.get('first'), null);
assert.ok(filesCache.get('second'));
filesCache.set('oversized', { source: 'z'.repeat(3_000_000) });
assert.equal(filesCache.get('oversized'), null);
filesCache.set('expired', { source: 'old' }, -1);
assert.equal(filesCache.get('expired'), null);
filesCache.clear();

// The analyzer must only request files that exist, to stay under the Workers
// subrequest limit, and must still find root files past the tree cap.
async function analyzeFakeRepo() {
  const filler = Array.from({ length: MAX_TREE_ITEMS }, (_, i) => `docs/page-${i}.md`);
  const paths = ['README.md', ...filler, 'package.json'];
  const requested: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const { pathname } = new URL(String(input));
    if (pathname.includes('/git/trees/')) {
      return Response.json({ tree: paths.map((path) => ({ path, type: 'blob', size: 2 })) });
    }
    const file = pathname.split('/contents/')[1];
    requested.push(file);
    return paths.includes(file)
      ? Response.json({ size: 2, encoding: 'base64', content: btoa('{}') })
      : new Response(null, { status: 404 });
  };
  try {
    const tree = await fetchRepoTree('owner', 'large-repo', 'main');
    const files = await fetchImportantFiles('owner', 'large-repo', 'main', tree);
    assert.deepEqual(requested.sort(), ['README.md', 'package.json']);
    assert.deepEqual(Object.keys(files).sort(), ['README.md', 'package.json']);
  } finally {
    globalThis.fetch = realFetch;
  }
}

analyzeFakeRepo().then(() => {
  console.log('Repository pagination, Worker memory-cache limits and analyzer requests passed');
});
