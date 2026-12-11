/**
 * Design system for the AHDORA native app.
 * PDF master spec tokens (2026-12-12): Light bg #F6F5F0, surface
 * #FFFFFF, text #172B2A, secondary #687875, primary #176B5B, gold
 * #B88A43 (rare accent), divider #E5E6DF, Quran page #FBF7EC.
 * Dark tokens live in appTheme.ts DARK. Light is first-run default.
 *
 * Palette — MIHRAB app UI, sampled from the Mihrab app screenshots
 * (~/workspace/user/media_library/image/, 2026-11-23 11:33–11:34) with
 * PIL pixel sampling — every value below traces to a screenshot:
 * - Primary green #176B5B — the "Morning" pill (11-33-34-88 Duas)
 *   and the "Unmark today" button (11-33-54-21 Fasting), both
 *   sampled twice; the marketing green behind them is #1E5D48.
 * - Deep green #176B5B — the Mihrab logo tile (11-33-31-61).
 * - Cream background #F6F5F0 — Duas screen bg (11-33-34-88) and
 *   Hifz screen bg (11-34-04-76), both sampled.
 * - Pale green tint #E2EEEA — "Fast kept" card (11-33-54-21) and
 *   the selected Translation tab (11-33-57-50), both sampled.
 * - Ink #191814 — Fasting/Duas titles; muted grey #888682 — Duas
 *   transliteration; bronze #847147 — "Juz" label (11-33-31-61).
 * - Dark navy #182626 — Tilawah player card (11-33-42-51); dark
 *   navy bg #101B1B + card #182626 + nav #161D37, light-blue accent
 *   #35A88B (play button) and muted #AAB8B2 (nav labels), all from
 *   the dark Home in 11-34-04-76.
 * The old Ice White / Deep Teal / Soft Peach palette is retired:
 * the `peach*` token names stay as aliases (screens use them) but
 * now point at the green tint — NO gold anywhere. The dark navy
 * Tilawah player card stays navy, as in the screenshots.
 */
import { StyleSheet } from 'react-native';

export const C = {
  // Mihrab palette (sampled — see the header comment for sources).
  green: '#176B5B', // primary green — headers, buttons, selected pills
  greenDeep: '#176B5B', // deep green — header gradient, pill nav, dark cards
  cream: '#F6F5F0', // cream/off-white app background
  tint: '#E5E6DF', // pale green tint — selected tabs, soft cards, hairlines
  bronze: '#B88A43', // muted bronze accent — mushaf "Juz" labels
  navy: '#182626', // dark navy — Tilawah player card (stays navy)
  skyBlue: '#35A88B', // light blue — accents on the navy player / dark mode
  mushafBg: '#FBF7EC', // mushaf page (sampled white, 11-33-31-61)
  mushafInk: '#172B2A',
  // Legacy token names — same values as above, so every screen that
  // already uses them picks up the Mihrab palette with no edits.
  ice: '#F6F5F0', // = cream
  white: '#FFFFFF',
  ink: '#172B2A',
  muted: '#687875',
  teal950: '#176B5B', // = greenDeep
  teal900: '#176B5B', // = greenDeep
  teal700: '#176B5B', // = green
  teal500: '#176B5B', // = green
  teal100: '#E5E6DF', // = tint
  peach: '#E5E6DF', // retired: soft peach is now the pale green tint
  peachMid: '#176B5B', // retired: peach accent is now the primary green
  peachInk: '#176B5B', // retired: dark text on tint
  red: '#C2402E',
  amber: '#B97A12',
  line: '#E5E6DF', // = tint
  // Preview extras.
  switchOff: '#9CA2AE', // sampled Mihrab toggle-off track (11-33-54-21)
  navInactive: '#AAB8B2', // pale tint text on the deep-green header/nav
  peachText: '#176B5B', // = green (dark text on tint surfaces)
  missedBg: '#FADFD9',
  missedBorder: '#F0B7AA',
  qazaBg: '#FCE9C8',
  qazaBorder: '#EBCB8B',
  // Aliases kept for screens written before the redesign — same values.
  teal: '#176B5B', // = teal700
  teal2: '#176B5B', // = teal500
  peach2: '#E5E6DF', // = tint
  peachDeep: '#176B5B', // = peachInk
} as const;

export const TOKENS = {
  light: { background: '#F6F5F0', surface: '#FFFFFF', text: '#172B2A', secondary: '#687875', primary: '#176B5B', gold: '#B88A43', divider: '#E5E6DF', quranPage: '#FBF7EC' },
  dark: { background: '#101B1B', surface: '#182626', text: '#F3F5F0', secondary: '#AAB8B2', primary: '#35A88B', gold: '#D3AA63', divider: '#2B3D3A', quranPage: '#FBF7EC' },
} as const;

export const S = {
  pad: 18,
  radius: 16, // card radius (preview .card)
  radiusSm: 12, // input radius (preview .field input)
  radiusLg: 24, // teal-head radius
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

export const makeT = (c: Palette) => StyleSheet.create({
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
});

/** Shared container / surface styles (preview .screen / .card / .field input). */
export const makeL = (c: Palette) => StyleSheet.create({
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
    padding: 16,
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
});

export const T = makeT(C);
export const L = makeL(C);
