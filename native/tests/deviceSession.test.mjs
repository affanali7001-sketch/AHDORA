import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDeviceSession, OWNER_KEY, stashKey } from '../src/lib/deviceSession.ts';

const PRAYER = '@ahdora/notif/prayerEnabled';
const CACHE = '@ahdora/profile/cache';

function setup() {
  const data = new Map();
  let block = null;
  let stops = 0;
  const session = createDeviceSession({
    storage: {
      getItem: async (k) => (data.has(k) ? data.get(k) : null),
      setItem: async (k, v) => void data.set(k, v),
      removeItem: async (k) => void data.delete(k),
    },
    readBlockChoices: async () => block,
    writeBlockChoices: async (c) => void (block = c),
    resetBlocker: async () => void (block = null),
    stopUserActivity: async () => void (stops += 1),
  });
  return { data, session, getBlock: () => block, setBlock: (b) => (block = b), stops: () => stops };
}

async function userA(t) {
  await t.session.begin('a');
  t.data.set(PRAYER, '1');
  t.data.set(CACHE, '{"name":"A"}');
  t.data.set('hifz:a', 'mine');
  t.setBlock({ blocked_packages: ['com.example.game'] });
}

test('logout clears profile cache, switches and blocker', async () => {
  const t = setup();
  await userA(t);
  await t.session.end();
  assert.equal(t.data.has(PRAYER), false);
  assert.equal(t.data.has(CACHE), false);
  assert.equal(t.data.has(OWNER_KEY), false);
  assert.equal(t.getBlock(), null);
  assert.equal(t.stops(), 1);
});

test('another user sees none of the previous user\'s settings', async () => {
  const t = setup();
  await userA(t);
  await t.session.end();
  await t.session.begin('b');
  assert.equal(t.data.has(PRAYER), false);
  assert.equal(t.getBlock(), null);
  assert.equal(t.data.get(OWNER_KEY), 'b');
});

test('the same user gets their settings back', async () => {
  const t = setup();
  await userA(t);
  await t.session.end();
  await t.session.begin('a');
  assert.equal(t.data.get(PRAYER), '1');
  assert.deepEqual(t.getBlock(), { blocked_packages: ['com.example.game'] });
  assert.equal(t.data.has(stashKey('a')), false);
});

test('per-user data is never deleted', async () => {
  const t = setup();
  await userA(t);
  await t.session.end();
  assert.equal(t.data.get('hifz:a'), 'mine');
});

test('expired session drops the cache but keeps the blocker on', async () => {
  const t = setup();
  await userA(t);
  await t.session.expire();
  assert.equal(t.data.has(CACHE), false);
  assert.equal(t.data.get(PRAYER), '1');
  assert.notEqual(t.getBlock(), null);
});

test('different user after an expired session still starts clean', async () => {
  const t = setup();
  await userA(t);
  await t.session.expire();
  await t.session.begin('b');
  assert.equal(t.data.has(PRAYER), false);
  assert.equal(t.getBlock(), null);
  assert.ok(t.data.has(stashKey('a')));
});

test('concurrent logouts do not overwrite the stash with empty values', async () => {
  const t = setup();
  await userA(t);
  await Promise.all([t.session.end(), t.session.end()]);
  await t.session.begin('a');
  assert.equal(t.data.get(PRAYER), '1');
});

test('first launch after the update keeps existing settings', async () => {
  const t = setup();
  t.data.set(PRAYER, '1');
  await t.session.begin('a');
  assert.equal(t.data.get(PRAYER), '1');
});

test('deleted account leaves no stash', async () => {
  const t = setup();
  await userA(t);
  await t.session.end();
  await t.session.forget('a');
  assert.equal(t.data.has(stashKey('a')), false);
});
