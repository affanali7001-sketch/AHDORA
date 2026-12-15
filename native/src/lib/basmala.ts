/**
 * AlQuran Cloud's `quran-uthmani` text (Tanzil encoding) carries the
 * Bismillah as a prefix of ayah 1 for every surah except 1 (where the
 * Bismillah IS ayah 1) and 9 (which has none). The readers draw the
 * Bismillah as its own line, so without this it appears twice.
 *
 * Deliberately narrow: only ayah 1, only surahs other than 1 and 9, and
 * only when the first four words are exactly the Bismillah's four words
 * once vowel marks are ignored. In every other case the text is returned
 * untouched. The ayah's own characters are never normalised or rewritten:
 * marks are ignored for the comparison only, and the result is a suffix
 * of the source string.
 */
const BASMALA_SKELETON = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

function skeleton(word: string): string {
  return word
    .replace(/[ؐ-ؚـً-ٰٟۖ-ۭ࣓-ࣿ﻿]/g, '')
    .replace(/ٱ/g, 'ا') // alef wasla → alef (comparison only)
    .replace(/ی/g, 'ي'); // farsi yeh → yeh (comparison only)
}

export function stripLeadingBasmala(
  text: string,
  surahNumber: number,
  numberInSurah: number,
): string {
  if (numberInSurah !== 1 || surahNumber === 1 || surahNumber === 9) return text;
  const match = /^[\s﻿]*(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(?=\S)/.exec(text);
  if (!match) return text;
  for (let i = 0; i < 4; i += 1) {
    if (skeleton(match[i + 1]) !== BASMALA_SKELETON[i]) return text;
  }
  return text.slice(match[0].length);
}
