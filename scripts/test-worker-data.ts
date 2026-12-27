import assert from 'node:assert/strict';
import { planFeedPage, buildFeedFromSlots } from '../lib/repo-feed';
import { filesCache } from '../lib/repo-analyzer/server-cache';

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
console.log('Repository pagination and Worker memory-cache limits passed');
