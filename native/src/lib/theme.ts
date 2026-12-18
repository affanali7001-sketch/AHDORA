/**
 * Design system for the AHDORA native app.
 * Premium redesign palette (latest order 2026-12-12, supersedes the
 * PDF/Mihrab tokens): dark bg #07140F, secondary #0D211A, card
 * #12302A, emerald #0F766E / #16877D, gold #E8C98E, text #F4EBD9,
 * secondary text #A9BDB3, muted #74887E, border #24473D. Light:
 * warm ivory bg, white/ivory cards, emerald actions, gold accent.
 * Quran page #FBF7EC in BOTH modes. Token names are unchanged so
 * every screen inherits the new palette; dark values live in
 * appTheme.ts DARK / DARK_PALETTE.
 */
import { StyleSheet } from 'react-native';

export const C = {
  // Premium light palette — warm ivory + emerald + gold accent.
  green: '#0F766E', // emerald — primary actions
  greenDeep: '#0B5F58', // deep emerald — headers, pill nav
  cream: '#FAF6EE', // warm ivory app background
  tint: '#E6F0EC', // pale emerald tint — selected tabs, soft cards
  bronze: '#B98A3E', // readable gold accent on ivory (decorative gold: TOKENS)
  navy: '#0D211A', // dark secondary — player card / dark surfaces
  skyBlue: '#16877D', // bright emerald accent
  mushafBg: '#FBF7EC', // Quran page — same in both modes
  mushafInk: '#20313A',
  gold: '#E8C98E', // gold accent (decorative / on dark)
  onPrimary: '#F4EBD9', // text on emerald surfaces
  surfaceAlt: '#F3ECDD', // secondary ivory surface
  // Legacy token names — same values as above, so every screen that
  // already uses them picks up the new palette with no edits.
  ice: '#FAF6EE', // = cream
  white: '#FFFDF7', // ivory-white card surface
  ink: '#1C2B33',
  muted: '#5F7183',
  teal950: '#0A4F4A',
  teal900: '#0B5F58', // = greenDeep
  teal700: '#0F766E', // = green
  teal500: '#16877D', // bright emerald
  teal100: '#E6F0EC', // = tint
  peach: '#E6F0EC', // retired name: soft surface tint
  peachMid: '#16877D', // retired name: bright emerald accent
  peachInk: '#0B5F58', // retired name: dark text on tint
  red: '#C2402E',
  amber: '#B97A12',
  line: '#E7DFCF', // warm ivory border
  switchOff: '#9CA2AE',
  navInactive: '#A9BDB3', // secondary text on dark nav/header
  peachText: '#0B5F58', // dark text on tint surfaces
  missedBg: '#FADFD9',
  missedBorder: '#F0B7AA',
  qazaBg: '#FCE9C8',
  qazaBorder: '#EBCB8B',
  // Aliases kept for screens written before the redesign — same values.
  teal: '#0F766E', // = teal700
  teal2: '#16877D', // = teal500
  peach2: '#E6F0EC', // = tint
  peachDeep: '#0B5F58', // = peachInk
} as const;

export const TOKENS = {
  light: { background: '#FAF6EE', surface: '#FFFDF7', surfaceAlt: '#F3ECDD', text: '#1C2B33', secondary: '#5F7183', muted: '#74887E', primary: '#0F766E', primaryBright: '#16877D', gold: '#E8C98E', divider: '#E7DFCF', quranPage: '#FBF7EC' },
  dark: { background: '#07140F', surface: '#12302A', surfaceAlt: '#0D211A', text: '#F4EBD9', secondary: '#A9BDB3', muted: '#74887E', primary: '#0F766E', primaryBright: '#16877D', gold: '#E8C98E', divider: '#24473D', quranPage: '#FBF7EC' },
} as const;

export const S = {
  pad: 18,
  radius: 20, // card radius (premium cards use 22 — see premium.tsx)
  radiusSm: 12, // input radius (preview .field input)
  radiusLg: 28, // hero / teal-head radius
  gap: 12,
  // Top clearance INSIDE the root SafeAreaView (which now supplies
  // the real status-bar inset on Android — see App.tsx). 20 + the
  // real inset ≈ the old 52 on a normal phone, without pushing
  // buttons under the status bar on tall-notch phones.
  screenTop: 20,
  screenBottom: 24, // pill nav is in-flow now (was 108 for the floating pill)
} as const;

/**
 * Font families. Loaded in App.tsx via expo-font `useFonts` with the
 * FontFamilyDefinition array form (SDK 58 docs), so one family name covers
 * all weights and `fontWeight` selects the face.
 * - sans: Plus Jakarta Sans 400/500/600/700/800 (@expo-google-fonts/plus-jakarta-sans)
 * - arabic: Amiri 400/700 (@expo-google-fonts/amiri)
 */
export const F = {
  sans: 'PlusJakartaSans',
  arabic: 'Amiri',
} as const;

/** Shared text styles (preview typography: H1 26/800, H2 19/800, sub 14/1.55). */
export type Palette = { [K in keyof typeof C]: string };

/**
 * Cache a style factory per palette object. The two palettes (light C and
 * the dark one) are module constants, so each screen builds its styles
 * once per theme instead of on every render.
 */
export function memoByPalette<T>(build: (c: Palette) => T): (c: Palette) => T {
  const cache = new WeakMap<object, T>();
  return (c) => {
    let hit = cache.get(c);
    if (hit === undefined) {
      hit = build(c);
      cache.set(c, hit);
    }
    return hit;
  };
}

export const makeT = memoByPalette((c: Palette) => StyleSheet.create({
  eyebrow: {
    fontFamily: F.sans,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: c.muted,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: F.sans,
    fontSize: 26,
    fontWeight: '800',
    color: c.ink,
    letterSpacing: -0.5,
    lineHeight: 31,
  },
  h2: {
    fontFamily: F.sans,
    fontSize: 19,
    fontWeight: '800',
    color: c.ink,
    letterSpacing: -0.2,
  },
  sub: {
    fontFamily: F.sans,
    fontSize: 14,
    color: c.muted,
    marginTop: 6,
    lineHeight: 22, // 14 * 1.55
  },
  cardTitle: {
    fontFamily: F.sans,
    fontSize: 15.5,
    fontWeight: '800',
    color: c.ink,
  },
  cardBody: {
    fontFamily: F.sans,
    fontSize: 14,
    color: c.muted,
    lineHeight: 20,
  },
  label: {
    fontFamily: F.sans,
    fontSize: 12.5,
    fontWeight: '700',
    color: c.teal700,
    marginBottom: 6,
  },
  arabic: { fontFamily: F.arabic },
  error: {
    fontFamily: F.sans,
    fontSize: 13,
    color: c.red,
    marginTop: 10,
    lineHeight: 18,
  },
  note: {
    fontFamily: F.sans,
    fontSize: 13,
    color: c.muted,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 18,
  },
}));

/** Shared container / surface styles (preview .screen / .card / .field input). */
export const makeL = memoByPalette((c: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.ice },
  scroll: {
    paddingHorizontal: S.pad,
    paddingTop: S.screenTop,
    paddingBottom: S.screenBottom,
  },
  scrollNoNav: {
    paddingHorizontal: S.pad,
    paddingTop: S.screenTop,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: c.white,
    borderRadius: S.radius,
    borderWidth: 1,
    borderColor: c.line,
    padding: 18,
  },
  input: {
    fontFamily: F.sans,
    backgroundColor: c.white,
    borderWidth: 1.5,
    borderColor: c.line,
    borderRadius: S.radiusSm,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: c.ink,
    marginBottom: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
}));

export const T = makeT(C);
export const L = makeL(C);
