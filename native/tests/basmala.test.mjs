import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripLeadingBasmala as strip } from '../src/lib/basmala.ts';

const B = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const B_95_97 = 'بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'; // shadda on the ba
const IKHLAS = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ';

test('removes the prefix from 112:1 and leaves the ayah byte-identical', () => {
  assert.equal(strip(`${B} ${IKHLAS}`, 112, 1), IKHLAS);
});
test('every surah 2..114 except 9', () => {
  for (let s = 2; s <= 114; s++) {
    if (s === 9) continue;
    assert.equal(strip(`${B} ${IKHLAS}`, s, 1), IKHLAS, `surah ${s}`);
  }
});
test('spelling variant used for surahs 95 and 97', () => {
  assert.equal(strip(`${B_95_97} ${IKHLAS}`, 95, 1), IKHLAS);
  assert.equal(strip(`${B_95_97} ${IKHLAS}`, 97, 1), IKHLAS);
});
test('leading BOM', () => {
  assert.equal(strip(`﻿${B} ${IKHLAS}`, 2, 1), IKHLAS);
});
test('Al-Fatiha 1:1 is the Bismillah and is never touched', () => {
  assert.equal(strip(B, 1, 1), B);
  assert.equal(strip(`${B} ${IKHLAS}`, 1, 1), `${B} ${IKHLAS}`);
});
test('surah 9 is never touched', () => {
  assert.equal(strip(`${B} ${IKHLAS}`, 9, 1), `${B} ${IKHLAS}`);
});
test('later ayahs are never touched (27:30 contains the Bismillah)', () => {
  const t = `إِنَّهُۥ مِن سُلَيْمَٰنَ وَإِنَّهُۥ ${B}`;
  assert.equal(strip(t, 27, 30), t);
  assert.equal(strip(`${B} ${IKHLAS}`, 112, 2), `${B} ${IKHLAS}`);
});
test('text without the prefix is unchanged (idempotent)', () => {
  assert.equal(strip(IKHLAS, 112, 1), IKHLAS);
  assert.equal(strip(strip(`${B} ${IKHLAS}`, 112, 1), 112, 1), IKHLAS);
});
test('never returns an empty ayah', () => {
  assert.equal(strip(B, 2, 1), B);
  assert.equal(strip(`${B}   `, 2, 1), `${B}   `);
});
test('a different four-word opening is unchanged', () => {
  const t = 'بِسْمِ ٱللَّهِ مَجْر۪ىٰهَا وَمُرْسَىٰهَآ إِنَّ';
  assert.equal(strip(t, 11, 1), t);
});
