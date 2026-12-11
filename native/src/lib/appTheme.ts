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
 * colors (Mihrab cream / green, see src/lib/theme.ts) are unchanged.
 */
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, type Palette } from './theme';

export type ThemePref = 'light' | 'system' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

/** Dark palette — PDF master spec (2026-12-12): bg #101B1B, surface
 * #182626, text #F3F5F0, secondary #AAB8B2, primary #35A88B, gold
 * #D3AA63 rare accent, divider #2B3D3A, Quran page #FBF7EC. */
export const DARK = {
  bg: '#101B1B',
  card: '#182626',
  border: '#2B3D3A',
  text: '#F3F5F0',
  muted: '#AAB8B2',
  accent: '#35A88B',
  chip: '#182626',
  peachBg: '#E5E6DF',
  peachText: '#176B5B',
  gold: '#D3AA63',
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

/** Semantic palette: same keys as light C, PDF dark tokens in dark.
 * Quran mushaf page stays #FBF7EC with dark ink in both themes. */
export const DARK_PALETTE: Palette = {
  green: '#35A88B', greenDeep: '#35A88B', cream: '#101B1B', tint: '#182626',
  bronze: '#D3AA63', navy: '#182626', skyBlue: '#35A88B',
  mushafBg: '#FBF7EC', mushafInk: '#172B2A',
  ice: '#101B1B', white: '#182626', ink: '#F3F5F0', muted: '#AAB8B2',
  teal950: '#35A88B', teal900: '#35A88B', teal700: '#35A88B', teal500: '#35A88B',
  teal100: '#182626', peach: '#182626', peachMid: '#35A88B', peachInk: '#35A88B',
  red: '#FF9D8A', amber: '#D3AA63', line: '#2B3D3A',
  switchOff: '#687875', navInactive: '#AAB8B2', peachText: '#35A88B',
  missedBg: '#3A2320', missedBorder: '#7A4038', qazaBg: '#3A2F1A', qazaBorder: '#7A5F2E',
  teal: '#35A88B', teal2: '#35A88B', peach2: '#182626', peachDeep: '#35A88B',
};

export function paletteFor(dark: boolean): Palette {
  return dark ? DARK_PALETTE : C;
}

/** Reactive semantic palette for screens/components. */
export function usePalette(): Palette {
  const { dark } = useAppTheme();
  return paletteFor(dark);
}
