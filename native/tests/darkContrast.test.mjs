import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/lib/appTheme.ts', import.meta.url), 'utf8');
const dark = Object.fromEntries(
  [...src.match(/export const DARK = \{([\s\S]*?)\} as const/)[1].matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)].map((m) => [m[1], m[2]]),
);
const lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('dark palette is green, not navy', () => {
  for (const k of ['bg', 'secondary', 'card']) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(dark[k].slice(i, i + 2), 16));
    assert.ok(g > b && g >= r, `${k} ${dark[k]} should lean green`);
  }
});
test('dark text is readable (WCAG AA)', () => {
  for (const bg of ['bg', 'card', 'secondary']) {
    assert.ok(ratio(dark.text, dark[bg]) >= 4.5, `text on ${bg}`);
    assert.ok(ratio(dark.muted, dark[bg]) >= 4.5, `muted on ${bg}`);
    assert.ok(ratio(dark.gold, dark[bg]) >= 4.5, `gold on ${bg}`);
  }
  assert.ok(ratio(dark.accent, dark.bg) >= 3, 'accent on bg (large/UI)');
});
