/**
 * App theme + display preferences (Noor Connect parity — built from
 * scratch, no Noor code).
 *
 * - Theme preference: 'light' | 'system' | 'dark'. Default 'light'.
 *   'system' follows the device appearance (Appearance API).
 * - Fluid animations: spring press-scale on buttons/tiles. Default ON.
 * - Splash greeting: Salam lines on the Welcome screen. Default ON.
 * - Home greeting: daily Salam greeting on Home. Default ON.
 *
 * All four are per-user AsyncStorage (`theme:*:<uid>`, same
 * `<feature>:<uid>` convention as hifz.ts / minimal.ts).
 *
 * Dark theme scope (honest): the dark variant is REAL and applies to
 * the app shell (App.tsx background), Home, Profile, Welcome and
 * Mood Remedy — the screens the user opens first — plus the press
 * animations gate in the shared ui components. Other screens still
 * render the light theme until they are migrated; the light theme
 * colors (warm ivory / emerald, see src/lib/theme.ts) are unchanged.
 */
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, type Palette } from './theme';

export type ThemePref = 'light' | 'system' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

/** Dark palette — premium redesign (2026-12-12): bg #07140F,
 * secondary #0D211A, card #12302A, emerald #0F766E/#16877D, gold
 * #E8C98E, text #F4EBD9, secondary #A9BDB3, muted #74887E,
 * border #24473D, Quran page #FBF7EC. */
export const DARK = {
  bg: '#07140F',
  secondary: '#0D211A',
  card: '#12302A',
  border: '#24473D',
  text: '#F4EBD9',
  muted: '#A9BDB3',
  mutedSoft: '#74887E',
  accent: '#16877D',
  primary: '#0F766E',
  chip: '#0D211A',
  peachBg: '#12302A',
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
  pref: 'light',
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
  return 'light';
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
  green: '#16877D', greenDeep: '#0F766E', cream: '#07140F', tint: '#0D211A',
  bronze: '#E8C98E', navy: '#0D211A', skyBlue: '#16877D',
  mushafBg: '#FBF7EC', mushafInk: '#20313A',
  gold: '#E8C98E', onPrimary: '#F4EBD9', surfaceAlt: '#0D211A',
  ice: '#07140F', white: '#12302A', ink: '#F4EBD9', muted: '#A9BDB3',
  teal950: '#0F766E', teal900: '#0F766E', teal700: '#16877D', teal500: '#16877D',
  teal100: '#0D211A', peach: '#0D211A', peachMid: '#16877D', peachInk: '#E8C98E',
  red: '#FF9D8A', amber: '#E8C98E', line: '#24473D',
  switchOff: '#74887E', navInactive: '#A9BDB3', peachText: '#E8C98E',
  missedBg: '#3A2320', missedBorder: '#7A4038', qazaBg: '#3A2F1A', qazaBorder: '#7A5F2E',
  teal: '#16877D', teal2: '#16877D', peach2: '#0D211A', peachDeep: '#E8C98E',
};

export function paletteFor(dark: boolean): Palette {
  return dark ? DARK_PALETTE : C;
}

/** Reactive semantic palette for screens/components. */
export function usePalette(): Palette {
  const { dark } = useAppTheme();
  return paletteFor(dark);
}
