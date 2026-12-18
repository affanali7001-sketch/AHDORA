/**
 * Shared navigation contract for the native app (Phase 2).
 *
 * State-based navigation (NOT Expo Router): Phase 1 deliberately used
 * state-based screens in App.tsx and this phase keeps it, so the
 * working login and the running Metro preview are not disturbed.
 * Every screen lives in src/screens/<Name>.tsx and exports a default
 * component named <Name>Screen accepting ScreenProps. App.tsx passes
 * all props to every screen; screens ignore what they don't need.
 */
import type { AppLanguage, UiLanguage } from './strings';
import type { AuthUser } from './api';

export type ScreenId =
  | 'welcome'
  | 'language'
  | 'login'
  | 'signup'
  | 'onboarding'
  | 'home'
  | 'dashboard'
  | 'prayer'
  | 'prayerJournal'
  | 'salahCalendar'
  | 'islamic-calendar'
  | 'search'
  | 'quran'
  | 'reader'
  | 'now-playing'
  | 'para'
  | 'lifeAyahs'
  | 'duas'
  | 'tasbeeh'
  | 'tasbihDesign'
  | 'hifz'
  | 'khatmah'
  | 'qibla'
  | 'fasting'
  | 'moodRemedy'
  | 'mosque'
  | 'study'
  | 'focus'
  | 'sleep'
  | 'appBlock'
  | 'challenges'
  | 'friends'
  | 'analytics'
  | 'notifications'
  | 'support'
  | 'profile'
  | 'more'
  | 'ibadat';

export type ScreenProps = {
  lang: AppLanguage;
  goTo: (s: ScreenId) => void;
  /** Go to the previous screen (no-op when there is none). */
  goBack: () => void;
  /** True when goBack has somewhere to go. */
  canGoBack: boolean;
  user: AuthUser | null;
  onLang: (l: AppLanguage) => void;
  /** Language picked on the language screen (en, hi, ur, hd, ar). */
  uiLang: UiLanguage;
  onUiLang: (l: UiLanguage) => void;
  onLoginSuccess: (u: AuthUser) => void;
  onLogout: () => Promise<void>;
  onOnboardingDone: () => void;
  /** True only when Onboarding is opened fresh after signup/login
   * (not when editing the profile) — shows the details-video popup. */
  freshOnboarding?: boolean;
};

/** Bottom pill nav (PDF grouping): Home, Quran, Salah, Focus, More.
 * No screen is deleted: Dashboard/Profile and every other screen stay
 * reachable from More (and existing Home tiles / entry points). */
export const PILL_NAV: ScreenId[] = ['home', 'quran', 'prayer', 'focus', 'more'];

/** PDF navigation grouping — every existing screen mapped to a destination. */
export const NAV_GROUPS: { title: string; screens: ScreenId[] }[] = [
  { title: 'Home', screens: ['home', 'dashboard', 'search', 'notifications'] },
  { title: 'Quran', screens: ['quran', 'reader', 'now-playing', 'para', 'duas', 'lifeAyahs', 'hifz', 'khatmah'] },
  { title: 'Salah', screens: ['prayer', 'prayerJournal', 'salahCalendar', 'qibla', 'islamic-calendar', 'fasting', 'mosque'] },
  { title: 'Focus', screens: ['study', 'focus', 'sleep', 'appBlock'] },
  { title: 'More', screens: ['tasbeeh', 'tasbihDesign', 'ibadat', 'challenges', 'friends', 'analytics', 'moodRemedy', 'profile', 'support'] },
];
