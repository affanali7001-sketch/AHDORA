/**
 * Design system for the AHDORA native app (batch 1 foundation,
 * 2026-12-16 — master-prompt reference images 01–09).
 *
 * - Dark: deep navy background, dark green-emerald surfaces,
 *   restrained gold accents, warm ivory text.
 * - Light: warm ivory background, ivory-white cards, emerald
 *   actions, readable bronze-gold accents.
 * - Quran page is #FBF7EC in BOTH modes (mushafBg / quranPage).
 * - Type: Plus Jakarta Sans (UI) + Amiri (Arabic), loaded in App.tsx.
 * - Cards radius 20 / 1px border, inputs radius 14 / min-height 52,
 *   touch targets 44–52 (S.touch / S.touchSm).
 *
 * Token names are unchanged from the previous palette so every screen
 * inherits the new values with no edits; dark values live in
 * appTheme.ts DARK / DARK_PALETTE. `green` is the accent-text colour
 * (bright enough on dark surfaces); `greenDeep` is the filled-primary
 * background (cream text on it stays readable in both modes).
 */
import { StyleSheet } from 'react-native';

export const C = {
  // Light palette — warm ivory + emerald + gold accent.
  green: '#0F766E', // emerald — accent text / icons
  greenDeep: '#0B5F58', // deep emerald — filled primary buttons, headers
  cream: '#FAF6EE', // warm ivory app background
  tint: '#E4EFE8', // pale emerald tint — selected tabs, soft cards
  bronze: '#9A742F', // readable gold accent on ivory
  navy: '#0A1F2B', // dark navy — player card / dark surfaces in light mode
  skyBlue: '#16877D', // bright emerald accent
  mushafBg: '#FBF7EC', // Quran page — same in both modes
  mushafInk: '#20313A',
  gold: '#E8C98E', // gold accent (decorative / on dark / CTA fill)
  goldDeep: '#9A742F', // gold for text/borders on light surfaces
  onGold: '#2A2110', // text on the gold CTA
  onPrimary: '#F5EBDD', // text on emerald surfaces
  surfaceAlt: '#F3ECDD', // secondary ivory surface
  // Legacy token names — same values as above, so every screen that
  // already uses them picks up the new palette with no edits.
  ice: '#FAF6EE', // = cream
  white: '#FFFDF7', // ivory-white card surface
  ink: '#1C2B33',
  muted: '#5C6E66',
  teal950: '#08423C',
  teal900: '#0B5F58', // = greenDeep
  teal700: '#0F766E', // = green
  teal500: '#16877D', // bright emerald
  teal100: '#E4EFE8', // = tint
  peach: '#E4EFE8', // retired name: soft surface tint
  peachMid: '#16877D', // retired name: bright emerald accent
  peachInk: '#0B5F58', // retired name: dark text on tint
  red: '#B93A28',
  amber: '#9A6206',
  line: '#E3D9C6', // warm ivory border
  switchOff: '#9AA79F',
  navInactive: '#B7C2B8', // secondary text on dark nav/header
  peachText: '#0B5F58', // dark text on tint surfaces
  missedBg: '#F9E3DC',
  missedBorder: '#EFB4A4',
  qazaBg: '#FCE9C8',
  qazaBorder: '#EBCB8B',
  // Aliases kept for screens written before the redesign — same values.
  teal: '#0F766E', // = teal700
  teal2: '#16877D', // = teal500
  peach2: '#E4EFE8', // = tint
  peachDeep: '#0B5F58', // = peachInk
} as const;

export const TOKENS = {
  light: {
    background: '#FAF6EE', surface: '#FFFDF7', surfaceAlt: '#F3ECDD',
    text: '#1C2B33', secondary: '#5C6E66', muted: '#7C8B83',
    primary: '#0B5F58', primaryBright: '#16877D', accent: '#0F766E',
    gold: '#E8C98E', goldDeep: '#9A742F', onGold: '#2A2110',
    divider: '#E3D9C6', quranPage: '#FBF7EC',
  },
  dark: {
    background: '#071321', surface: '#0D2B29', surfaceAlt: '#0A1F2B',
    text: '#F5EBDD', secondary: '#B7C2B8', muted: '#8FA39B',
    primary: '#0F766E', primaryBright: '#1FA08F', accent: '#2FB3A3',
    gold: '#E8C98E', goldDeep: '#E8C98E', onGold: '#2A2110',
    divider: '#1F4741', quranPage: '#FBF7EC',
  },
} as const;

export const S = {
  pad: 18,
  radius: 20, // card radius (premium + ui cards both use this)
  radiusSm: 14, // input radius
  radiusLg: 28, // hero / teal-head radius
  gap: 12,
  touch: 48, // standard touch target
  touchSm: 44, // minimum touch target (small buttons, icon buttons)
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

/** Shared text styles (H1 26/800, H2 19/800, sub 14/1.55). */
export type Palette = { [K in keyof typeof C]: string };

export const makeT = (c: Palette) => StyleSheet.create({
  eyebrow: {
    fontFamily: F.sans,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: c.goldDeep,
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
    color: c.green,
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

/** Shared container / surface styles. */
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
    padding: 18,
  },
  input: {
    fontFamily: F.sans,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: S.radiusSm,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: c.ink,
    marginBottom: 4,
    minHeight: 52,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});

export const T = makeT(C);
export const L = makeL(C);
