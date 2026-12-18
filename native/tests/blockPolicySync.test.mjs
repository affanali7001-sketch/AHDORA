import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkgs = (s) => [...s.matchAll(/"([a-z0-9_.]+)"/g)].map((m) => m[1]);
test('picker exclusion list matches BlockPolicy', () => {
  const p = readFileSync(new URL('../plugins/ahdora-block/BlockPolicy.kt', import.meta.url), 'utf8');
  const a = readFileSync(new URL('../app/AhdoraBlock.kt', import.meta.url), 'utf8');
  const sets = [...p.matchAll(/val (?:TRANSIENT|ESSENTIAL): Set<String> = setOf\(([\s\S]*?)\n?\s*\)\n/g)];
  const policy = new Set(sets.flatMap((m) => pkgs(m[1])));
  const inline = new Set(pkgs(a.match(/NEVER_BLOCKABLE: Set<String> = setOf\(([\s\S]*?)\n\)/)[1]));
  assert.ok(policy.size > 30);
  assert.deepEqual([...inline].sort(), [...policy].sort());
});
