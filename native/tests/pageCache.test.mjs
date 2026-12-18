import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPageCache } from '../src/lib/pageCache.ts';

const valid = (v) => Array.isArray(v) && v.length > 0;
function setup(fetchImpl) {
  const store = new Map();
  let calls = 0;
  const cache = createPageCache({
    namespace: 't',
    totalPages: 604,
    isValid: valid,
    storage: {
      getItem: async (k) => store.get(k) ?? null,
      setItem: async (k, v) => void store.set(k, v),
    },
    fetchPage: async (p) => { calls += 1; return fetchImpl(p); },
  });
  return { cache, store, calls: () => calls };
}

test('second read of a page does not fetch again', async () => {
  const t = setup((p) => [p]);
  await t.cache.get(5); await t.cache.get(5);
  assert.equal(t.calls(), 1);
});
test('stored copy is returned unchanged, also after restart', async () => {
  const t = setup((p) => [{ text: 'x', p }]);
  const first = await t.cache.get(7);
  const t2 = createPageCache({ namespace: 't', totalPages: 604, isValid: valid,
    storage: { getItem: async (k) => t.store.get(k) ?? null, setItem: async () => {} },
    fetchPage: async () => { throw new Error('offline'); } });
  assert.deepEqual(await t2.get(7), first);
});
test('invalid data is shown but never stored', async () => {
  const t = setup(() => []);
  await t.cache.get(3);
  assert.equal(t.store.size, 0);
});
test('corrupt stored copy is refetched', async () => {
  const t = setup((p) => [p]);
  t.store.set('t:9', '{not json');
  assert.deepEqual(await t.cache.get(9), [9]);
});
test('failed fetch is not cached and can be retried', async () => {
  let fail = true;
  const t = setup((p) => { if (fail) throw new Error('x'); return [p]; });
  await assert.rejects(t.cache.get(2));
  fail = false;
  assert.deepEqual(await t.cache.get(2), [2]);
});
test('parallel reads share one fetch; prefetch skips out-of-range', async () => {
  const t = setup((p) => [p]);
  await Promise.all([t.cache.get(4), t.cache.get(4)]);
  t.cache.prefetch([0, 605, 5]);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(t.calls(), 2);
});
