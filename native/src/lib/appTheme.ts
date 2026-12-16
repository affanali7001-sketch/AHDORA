/**
 * App theme + display preferences (Noor Connect parity — built from
 * scratch, no Noor code).
 *
 * - Theme preference: 'light' | 'system' | 'dark'. Default 'system'
 *   (batch 1, 2026-12-16): a fresh install follows the Android
 *   appearance via the Appearance API + app.json
 *   userInterfaceStyle "automatic"; a stored choice always wins.
 * - Fluid animations: spring press-scale on buttons/tiles. Default ON.
 * - Splash greeting: Salam lines on the Welcome screen. Default ON.
 * - Home greeting: daily Salam greeting on Home. Default ON.
 *
 * All four are per-user AsyncStorage (`theme:*:<uid>`, same
 * `<feature>:<uid>` convention as hifz.ts / minimal.ts).
 *
 * Dark theme scope (honest): every screen/component that reads the
 * semantic palette via usePalette() follows the resolved theme.
 * Screens still hard-coding light colours render light until their
 * batch migrates them; the light theme (warm ivory / emerald, see
 * src/lib/theme.ts) is unchanged in spirit.
 */
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, type Palette } from './theme';

export type ThemePref = 'light' | 'system' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

/** Dark palette — batch 1 foundation (2026-12-16, reference images
 * 01–09): deep navy bg #071321, dark green-emerald card #0D2B29,
 * navy secondary #0A1F2B, tint/chip #123832, border #1F4741,
 * warm text #F5EBDD, secondary #B7C2B8, muted #8FA39B, emerald
 * primary #0F766E, bright accent #2FB3A3, restrained gold #E8C98E,
 * Quran page #FBF7EC. */
export const DARK = {
  bg: '#071321',
  secondary: '#0A1F2B',
  card: '#0D2B29',
  border: '#1F4741',
  text: '#F5EBDD',
  muted: '#B7C2B8',
  mutedSoft: '#8FA39B',
  accent: '#2FB3A3',
  primary: '#0F766E',
  chip: '#123832',
  peachBg: '#123832',
  peachText: '#E8C98E',
  gold: '#E8C98E',
  quranPage: '#FBF7EC',
} as const;

type ThemeState = {
  pref: ThemePref;
  animations: boolean;
  splashGreeting: boolean;
  homeGreeting: boolean;
  systemDark: boolean;
};

let currentUid = 'anon';
let loadedUid: string | null = null;
let appearanceWired = false;

let state: ThemeState = {
  pref: 'system',
  animations: true,
  splashGreeting: true,
  homeGreeting: true,
  systemDark: Appearance.getColorScheme() === 'dark',
};

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function getSnapshot(): ThemeState {
  return state;
}

function setState(patch: Partial<ThemeState>): void {
  state = { ...state, ...patch };
  emit();
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): ResolvedTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'system') return systemDark ? 'dark' : 'light';
  return 'light';
}

function prefKey(uid: string): string {
  return `theme:pref:${uid}`;
}
function animationsKey(uid: string): string {
  return `theme:animations:${uid}`;
}
function splashKey(uid: string): string {
  return `theme:splash:${uid}`;
}
function homeGreetKey(uid: string): string {
  return `theme:homeGreet:${uid}`;
}

function parseBool(raw: string | null, fallback: boolean): boolean {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

function parsePref(raw: string | null): ThemePref {
  if (raw === 'dark' || raw === 'system' || raw === 'light') return raw;
  return 'system';
}

/**
 * Load this user's display prefs into the store. Called by App.tsx
 * when the user changes (and once at startup for 'anon'). Safe to
 * call repeatedly — reloads only when the uid changed.
 */
export function initAppTheme(uid: string): void {
  currentUid = uid;
  if (loadedUid === uid) return;
  loadedUid = uid;
  if (!appearanceWired) {
    appearanceWired = true;
    Appearance.addChangeListener(({ colorScheme }) => {
      setState({ systemDark: colorScheme === 'dark' });
    });
  }
  void Promise.all([
    AsyncStorage.getItem(prefKey(uid)),
    AsyncStorage.getItem(animationsKey(uid)),
    AsyncStorage.getItem(splashKey(uid)),
    AsyncStorage.getItem(homeGreetKey(uid)),
  ])
    .then(([pref, anim, splash, home]) => {
      if (currentUid !== uid) return;
      setState({
        pref: parsePref(pref),
        animations: parseBool(anim, true),
        splashGreeting: parseBool(splash, true),
        homeGreeting: parseBool(home, true),
      });
    })
    .catch(() => undefined);
}

export type AppTheme = {
  pref: ThemePref;
  resolved: ResolvedTheme;
  dark: boolean;
  animations: boolean;
  splashGreeting: boolean;
  homeGreeting: boolean;
};

/** Reactive hook — re-renders when any display pref changes. */
export function useAppTheme(): AppTheme {
  const s = useSyncExternalStore(subscribe, getSnapshot);
  const resolved = resolveTheme(s.pref, s.systemDark);
  return {
    pref: s.pref,
    resolved,
    dark: resolved === 'dark',
    animations: s.animations,
    splashGreeting: s.splashGreeting,
    homeGreeting: s.homeGreeting,
  };
}

/** Non-hook read for places that cannot use hooks (e.g. style helpers). */
export function getAppTheme(): AppTheme {
  const resolved = resolveTheme(state.pref, state.systemDark);
  return {
    pref: state.pref,
    resolved,
    dark: resolved === 'dark',
    animations: state.animations,
    splashGreeting: state.splashGreeting,
    homeGreeting: state.homeGreeting,
  };
}

export function setThemePref(uid: string, pref: ThemePref): void {
  setState({ pref });
  void AsyncStorage.setItem(prefKey(uid), pref).catch(() => undefined);
}

export function setAnimationsPref(uid: string, on: boolean): void {
  setState({ animations: on });
  void AsyncStorage.setItem(animationsKey(uid), on ? 'true' : 'false').catch(() => undefined);
}

export function setSplashGreetingPref(uid: string, on: boolean): void {
  setState({ splashGreeting: on });
  void AsyncStorage.setItem(splashKey(uid), on ? 'true' : 'false').catch(() => undefined);
}

export function setHomeGreetingPref(uid: string, on: boolean): void {
  setState({ homeGreeting: on });
  void AsyncStorage.setItem(homeGreetKey(uid), on ? 'true' : 'false').catch(() => undefined);
}

/** Semantic palette: same keys as light C, premium dark tokens in dark.
 * Quran mushaf page stays #FBF7EC with dark ink in both themes. */
export const DARK_PALETTE: Palette = {
  // green = bright accent text on dark; greenDeep = filled-primary bg.
  green: '#2FB3A3', greenDeep: '#0F766E', cream: '#071321', tint: '#123832',
  bronze: '#E8C98E', navy: '#0A1F2B', skyBlue: '#2FB3A3',
  mushafBg: '#FBF7EC', mushafInk: '#20313A',
  gold: '#E8C98E', goldDeep: '#E8C98E', onGold: '#2A2110',
  onPrimary: '#F5EBDD', surfaceAlt: '#0A1F2B',
  ice: '#071321', white: '#0D2B29', ink: '#F5EBDD', muted: '#B7C2B8',
  teal950: '#0C5F57', teal900: '#0A4F47', teal700: '#16877D', teal500: '#1FA08F',
  teal100: '#123832', peach: '#123832', peachMid: '#1FA08F', peachInk: '#E8C98E',
  red: '#FF9D8A', amber: '#E8C98E', line: '#1F4741',
  switchOff: '#5F726B', navInactive: '#B7C2B8', peachText: '#E8C98E',
  missedBg: '#3A2320', missedBorder: '#7A4038', qazaBg: '#38301B', qazaBorder: '#7A5F2E',
  teal: '#16877D', teal2: '#1FA08F', peach2: '#123832', peachDeep: '#E8C98E',
};

export function paletteFor(dark: boolean): Palette {
  return dark ? DARK_PALETTE : C;
}

/** Reactive semantic palette for screens/components. */
export function usePalette(): Palette {
  const { dark } = useAppTheme();
  return paletteFor(dark);
}
