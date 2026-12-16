/**
 * Profile — rebuilt to the approved preview (§24 in the preview file).
 * Top row: 58px teal avatar + name + "Diploma CS · 4th Semester ·
 * Akkalkuwa" (REAL, from the user's profile — parts that are missing
 * are simply left out, never invented). No email, no verified line,
 * no dark card. Peach "Edit profile" → Onboarding, ghost "Namaz ke
 * time badlo" → Prayer. Settings card: Uninstall protection (REAL
 * Device Admin — the switch shows the live admin state from
 * DevicePolicyManager and tapping it opens Android's own activation
 * screen; it never was, and never pretends to be, a saved flag), Language (→
 * language screen), Notifications (→ Notifications), Password badlo
 * (REAL — POST /api/auth/forgot-password sends the reset link to the
 * user's own email and shows the real response). Points & badges card
 * with REAL server points. Soft red-text Log out. The delete note
 * opens a REAL export/delete section: data export (GET
 * /api/auth/export, shared as a file) and account deletion (DELETE
 * /api/auth/account with password confirmation, then logout).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { apiFetch, changePassword } from '../lib/api';
import { isDeviceAdminAvailable, checkAdminSetup, openAppInfoSettings, openDeviceAdminSecuritySettings, requestDeviceAdminActivation } from '../lib/deviceAdmin';
import type { ScreenProps } from '../lib/nav';
import { stringsFor, type AppLanguage } from '../lib/strings';
import { loadMinimal, saveMinimal } from '../lib/minimal';
import { Ionicons } from '@expo/vector-icons';
import {
  setAnimationsPref,
  setHomeGreetingPref,
  setSplashGreetingPref,
  setThemePref,
  useAppTheme,
  usePalette,
  type ThemePref,
} from '../lib/appTheme';
import { makeL, makeT, type Palette } from '../lib/theme';
import { Card, Input, PillButton, SegmentedControl, Switch } from '../components/ui';
import { Avatar } from '../components/premium';
import TutorialVideo from '../components/TutorialVideo';
import { HOW_TO_USE_VIDEO_URL } from '../lib/videos';
import { getNotificationPermissionDetail } from '../lib/prayerNotifications';
import {
  getProfile,
  loadCachedProfile,
  rewardsSummary,
  type ProfileData,
  type RewardsSummary,
} from '../lib/apiSocial';

/** Local strings for the Minimal toggle (Tasbeeh pattern — strings.ts untouched). */
const STRINGS: Record<AppLanguage, { minimalT: string; minimalS: string }> = {
  en: {
    minimalT: 'Minimal today view',
    minimalS: 'Home shows only the next prayer and today’s prayer times — no tiles, no summary.',
  },
  hi: {
    minimalT: 'Minimal aaj ka view',
    minimalS: 'Home par sirf agli namaz aur aaj ke namaz ke time dikhenge — na tiles, na summary.',
  },
};

function profileStr(profile: ProfileData | null, key: string): string {
  if (!profile) return '';
  const value = profile[key];
  return typeof value === 'string' ? value : '';
}

function ordinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

/** "Class 8" for a school student, "4th Semester" for a college student — never a bare number. */
function eduDetail(profile: ProfileData | null): string {
  const classYear = profileStr(profile, 'classYear').trim();
  if (classYear) {
    const n = Number(classYear);
    return Number.isInteger(n) ? `Class ${n}` : classYear;
  }
  const semester = profileStr(profile, 'semester').trim();
  if (semester) {
    const n = Number(semester);
    return Number.isInteger(n) ? `${ordinal(n)} Semester` : semester;
  }
  return '';
}

export default function ProfileScreen({ lang, goTo, user, onLogout }: ScreenProps) {
  const s = stringsFor(lang);
  const ms = STRINGS[lang];
  const th = useAppTheme();
  const c = usePalette();
  const t = makeT(c);
  const l = makeL(c);
  const styles = makeStyles(c);
  const uid = user?.id ?? 'anon';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<ProfileData | null>(null);
  /** True when the profile shown is the last saved copy because the
      server refresh failed — the note under the error says so. */
  const [profileCached, setProfileCached] = useState(false);
  const [rewards, setRewards] = useState<RewardsSummary | null>(null);
  const [uninstall, setUninstall] = useState(false);
  // False in Expo Go / on iOS, where the native admin module does
  // not exist — the switch is then disabled and the note says so.
  const [adminAvailable, setAdminAvailable] = useState(false);
  // Set when the system activation screen could not be opened at
  // all — the switch then shows this honest error + a retry and a
  // Security-settings fallback, instead of silently doing nothing.
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);
  /** True when the module is present but the receiver is NOT in
      this build — a reinstall-the-APK problem, not a user step. */
  const [adminReceiverMissing, setAdminReceiverMissing] = useState(false);
  /** True when the user came back from the system activation
      screen and the admin is STILL off — that is the Android 13+
      "restricted settings" block (sideloaded APK), and the screen
      must say so with the manual steps, not stay silent. */
  const [adminReturnHint, setAdminReturnHint] = useState(false);
  /** Set when the toggle was tapped and the system screen opened;
      cleared when the admin is found active. */
  const triedActivationRef = useRef(false);
  /** True after the first load finished — later reloads (e.g. coming
      back from the system activation screen) must NOT flash the whole
      screen to a spinner: that flash is exactly what the user saw as
      "sirf refresh ho raha hai" when the toggle did nothing. */
  const loadedOnce = useRef(false);
  const [minimal, setMinimal] = useState(false);
  // Live notification-permission state for the Notifications row:
  // when permission is missing the row says so honestly, so the
  // user knows tapping it is the way to turn alerts on.
  const [notifPermOff, setNotifPermOff] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [resetNote, setResetNote] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [passNote, setPassNote] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteNote, setDeleteNote] = useState('');
  const [exportBusy, setExportBusy] = useState(false);
  const [exportNote, setExportNote] = useState('');

  const load = useCallback(async () => {
    // Only the FIRST load shows the full-screen spinner; later
    // reloads update the rows silently (see loadedOnce above).
    const first = !loadedOnce.current;
    if (first) {
      setLoading(true);
      setError('');
    }
    // 2026-11-23 (Run #48): the uninstall toggle sat DEAD on the
    // phone even though every permission was granted — because this
    // load() awaited getProfile() in the same Promise.all as the
    // Device Admin check. When the profile fetch failed (the
    // intermittent "Request failed" — see Problem 2), the whole
    // Promise.all rejected, setAdminAvailable() never ran, the
    // switch stayed disabled and showed "Needs the installed APK"
    // on a real APK. The toggle must NEVER depend on the server:
    // the local, on-device checks run first, in their own block,
    // so a failing network call cannot disable them.
    //
    // 2026-11-24 (Batch 4): the toggle STILL would not turn on
    // after that fix. The receiver and the module were verified
    // present in the Run #53 APK (manifest + dex + policy XML all
    // there), so the failure is not the build — it is Android 13+
    // "restricted settings": a sideloaded APK (installed outside
    // the Play Store) cannot activate Device Admin until the user
    // allows restricted settings (Settings → Apps → AHDORA → ⋮ →
    // Allow restricted settings). The switch therefore shows the
    // exact manual steps when the admin is off, and the return
    // from the system screen is checked properly (below).
    try {
      const [setup, minimalStored, permDetail] = await Promise.all([
        checkAdminSetup(),
        loadMinimal(uid),
        getNotificationPermissionDetail(),
      ]);
      const available = isDeviceAdminAvailable();
      setAdminAvailable(available);
      setUninstall(setup.active);
      setAdminReceiverMissing(available && !setup.receiverPresent);
      setMinimal(minimalStored);
      setNotifPermOff(permDetail.status !== 'granted');
      if (setup.active) {
        // Activation worked — clear the failed-attempt hint.
        triedActivationRef.current = false;
        setAdminReturnHint(false);
      } else if (triedActivationRef.current) {
        // Came back from the system screen and it is still off:
        // show the restricted-settings steps, not silence.
        setAdminReturnHint(true);
      }
    } catch {
      // Even if a local check throws, report the module's real
      // availability so the switch is not left disabled by default.
      setAdminAvailable(isDeviceAdminAvailable());
    }
    // The server data is independent: a failure here blanks only
    // the profile/rewards rows, never the Settings toggles above.
    // And even those rows fall back to the last saved profile copy
    // (2026-11-23, Run #48: the intermittent "Request failed" left
    // the subtitle blank) — shown with a "refresh failed" note,
    // never as if it were fresh server data.
    try {
      const [prof, rw] = await Promise.all([getProfile(), rewardsSummary()]);
      setProfile(prof.profile);
      setProfileCached(false);
      setRewards(rw);
      // The switch shows the REAL Device Admin state, never a saved
      // flag: true only while AHDORA is an active device admin.
      // (The old AsyncStorage flag '@ahdora/profile/uninstallProtection'
      // did nothing at all — it is no longer read or written. A stale
      // value left on the phone from an older build is inert.)
      if (first) setError('');
    } catch (e) {
      const cached = await loadCachedProfile();
      if (cached?.profile) {
        setProfile(cached.profile);
        setProfileCached(true);
      }
      if (first) setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      if (first) {
        loadedOnce.current = true;
        setLoading(false);
      }
    }
  }, [s.errorGeneric, uid]);

  useEffect(() => {
    void load();
  }, [load]);

  // The toggle opens Android Settings, where the user activates (or
  // deactivates) the admin and comes back. Re-check the real admin
  // state every time the app comes back to the foreground — the
  // AppBlock screen uses this same pattern for its permissions.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => sub.remove();
  }, [load]);

  /**
   * The switch shows the REAL native state and never flips itself:
   * tapping it opens Android's own device-admin screen, where the
   * user taps Activate (or Deactivate when it is already on).
   * Android never lets an app activate an admin silently. The
   * switch updates when the app comes back (see the AppState
   * listener). Turning OFF also goes through that system screen on
   * purpose — a one-tap off inside the app would make the
   * protection meaningless. In Expo Go the module is missing and
   * this is a no-op.
   *
   * 2026-11-23 fix: the old call was fire-and-forget and returned
   * nothing, so when the system screen failed to open the toggle
   * just sat there while load() flashed the screen — "sirf refresh
   * ho raha hai". Now the native call reports whether the screen
   * actually opened; on failure the error + retry + Security
   * settings fallback are shown below the switch instead of a
   * dead toggle.
   */
  async function toggleUninstall() {
    if (adminBusy) return;
    setAdminBusy(true);
    setAdminError(null);
    setAdminReturnHint(false);
    try {
      const res = await requestDeviceAdminActivation();
      if (!res.opened) {
        setAdminError(
          res.error === 'receiver-missing' ? s.pfUninstallNoReceiver : s.pfUninstallFailed,
        );
        return;
      }
      // The system screen opened; the AppState listener re-reads
      // the real state when the user comes back. Re-check twice:
      // the old single 1.2s check fired while the user was still
      // reading the system screen (before they could tap
      // Activate), so a successful activation looked like a
      // failure. The 6s check catches a slow tap; the AppState
      // listener catches the return itself.
      triedActivationRef.current = true;
      setTimeout(() => {
        void load();
      }, 1500);
      setTimeout(() => {
        void load();
      }, 6000);
    } finally {
      setAdminBusy(false);
    }
  }

  async function openAppInfo() {
    await openAppInfoSettings();
  }

  async function openAdminSecuritySettings() {
    await openDeviceAdminSecuritySettings();
  }

  async function toggleMinimal(value: boolean) {
    setMinimal(value);
    await saveMinimal(uid, value);
  }

  async function sendResetLink() {
    if (!user?.email || resetBusy) return;
    setResetBusy(true);
    setResetNote('');
    setError('');
    try {
      const response = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown; message?: unknown };
      if (!response.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : s.errorGeneric);
      }
      setResetNote(s.pfResetSent);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setResetBusy(false);
    }
  }

  async function changePass() {
    if (!oldPass || !newPass || passBusy) return;
    setPassBusy(true);
    setPassNote('');
    setError('');
    try {
      await changePassword(oldPass, newPass);
      setOldPass('');
      setNewPass('');
      setPassNote(s.pfPassChanged);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setPassBusy(false);
    }
  }

  async function exportData() {
    if (exportBusy) return;
    setExportBusy(true);
    setExportNote('');
    setError('');
    try {
      const response = await apiFetch('/api/auth/export', { method: 'GET' });
      const text = await response.text();
      if (!response.ok) {
        const data = JSON.parse(text || '{}') as { error?: unknown };
        throw new Error(typeof data.error === 'string' ? data.error : s.errorGeneric);
      }
      await Share.share({ message: text, title: 'ahdora-export.json' });
      setExportNote(s.pfExportDone);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setExportBusy(false);
    }
  }

  async function deleteAccount() {
    if (!deletePassword || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteNote('');
    setError('');
    try {
      const response = await apiFetch('/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      });
      if (!response.ok && response.status !== 204) {
        const data = (await response.json().catch(() => ({}))) as { error?: unknown };
        throw new Error(typeof data.error === 'string' ? data.error : s.errorGeneric);
      }
      await onLogout();
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setDeleteBusy(false);
    }
  }

  const subParts = [
    profileStr(profile, 'course'),
    eduDetail(profile),
    profileStr(profile, 'city'),
  ].filter((v) => v.length > 0);

  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      {/* Identity card — real name + profile parts only, nothing invented */}
      <View style={styles.identityCard}>
        <Avatar name={user?.name ?? '?'} size={62} />
        <View style={{ flex: 1 }}>
          <Text style={t.h2}>{user?.name ?? ''}</Text>
          {subParts.length > 0 ? (
            <Text style={[t.sub, { marginTop: 3 }]}>{subParts.join(' · ')}</Text>
          ) : null}
        </View>
        <Ionicons name="shield-checkmark-outline" size={22} color={c.bronze} />
      </View>

      {loading ? (
        <ActivityIndicator color={c.teal700} style={{ marginVertical: 24 }} />
      ) : (
        <View>
          {error ? <Text style={t.error}>{error}</Text> : null}
          {profileCached ? (
            <Text style={styles.honestNote}>
              {s.pfCachedNote}
            </Text>
          ) : null}

          <PillButton label={s.pfEdit} variant="peach" block onPress={() => goTo('onboarding')} />
          <PillButton label={s.pfNamazEdit} variant="ghost" block onPress={() => goTo('prayer')} />

          {/* Settings */}
          <Card>
            <Text style={t.cardTitle}>{s.pfSettings}</Text>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="shield-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.pfUninstallT}</Text>
                <Text style={styles.rowSub}>{s.pfUninstallS}</Text>
              </View>
              <Switch
                value={uninstall}
                disabled={!adminAvailable || adminBusy}
                onValueChange={() => void toggleUninstall()}
              />
            </View>
            <Text
              style={uninstall && adminAvailable ? styles.okNote : styles.honestNote}
            >
              {adminAvailable
                ? uninstall
                  ? s.pfUninstallOn
                  : s.pfUninstallOff
                : s.pfUninstallNeedApk}
            </Text>
            {adminError ? (
              <View>
                <Text style={[t.error, { marginTop: 8 }]}>{adminError}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <PillButton
                    label={s.pfUninstallRetry}
                    small
                    onPress={() => void toggleUninstall()}
                    disabled={adminBusy}
                  />
                  <PillButton
                    label={s.pfUninstallOpenSecurity}
                    small
                    variant="ghost"
                    onPress={() => void openAdminSecuritySettings()}
                  />
                </View>
              </View>
            ) : null}
            {adminReceiverMissing ? (
              <Text style={[t.error, { marginTop: 8 }]}>{s.pfUninstallNoReceiver}</Text>
            ) : null}
            {adminReturnHint && !uninstall ? (
              <Text style={[t.error, { marginTop: 8 }]}>{s.pfUninstallStillOff}</Text>
            ) : null}
            {/* The switch alone cannot turn protection on for an
                app installed outside the Play Store: Android 13+
                blocks Device Admin until restricted settings are
                allowed. Show the exact steps + the two manual
                doors (App settings holds the ⋮ → Allow restricted
                settings menu; Security settings holds the Device
                admin apps list) whenever the admin is off, so the
                user is never left with a dead toggle. */}
            {adminAvailable && !uninstall && !adminReceiverMissing ? (
              <View>
                <Text style={styles.honestNote}>
                  {s.pfUninstallRestricted}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <PillButton
                    label={s.pfUninstallOpenAppSettings}
                    small
                    onPress={() => void openAppInfo()}
                  />
                  <PillButton
                    label={s.pfUninstallOpenSecurity}
                    small
                    variant="ghost"
                    onPress={() => void openAdminSecuritySettings()}
                  />
                </View>
              </View>
            ) : null}
            <Text style={styles.honestNote}>{s.pfUninstallNote}</Text>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="layers-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{ms.minimalT}</Text>
                <Text style={styles.rowSub}>{ms.minimalS}</Text>
              </View>
              <Switch value={minimal} onValueChange={(v) => void toggleMinimal(v)} />
            </View>
            {/* Display — theme, animations, greetings */}
            <Text style={styles.sectionLabel}>{s.setDisplay}</Text>
            <View style={[styles.row, styles.columnRow]}>
              <View style={styles.themeHead}>
                <View style={styles.rowIcon}>
                  <Ionicons name="color-palette-outline" size={19} color={c.teal700} />
                </View>
                <Text style={styles.rowLabel}>{s.setTheme}</Text>
              </View>
              <Text style={styles.rowSub}>{s.setThemeSub}</Text>
              <SegmentedControl<ThemePref>
                options={[
                  { label: s.setThemeLight, value: 'light' },
                  { label: s.setThemeSystem, value: 'system' },
                  { label: s.setThemeDark, value: 'dark' },
                ]}
                value={th.pref}
                onChange={(v) => setThemePref(uid, v)}
              />
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="sparkles-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.setAnim}</Text>
                <Text style={styles.rowSub}>{s.setAnimSub}</Text>
              </View>
              <Switch value={th.animations} onValueChange={(v) => setAnimationsPref(uid, v)} />
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="sunny-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.setSplash}</Text>
                <Text style={styles.rowSub}>{s.setSplashSub}</Text>
              </View>
              <Switch value={th.splashGreeting} onValueChange={(v) => setSplashGreetingPref(uid, v)} />
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="home-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.setHomeGreet}</Text>
                <Text style={styles.rowSub}>{s.setHomeGreetSub}</Text>
              </View>
              <Switch value={th.homeGreeting} onValueChange={(v) => setHomeGreetingPref(uid, v)} />
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="globe-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.pfLangT}</Text>
                <Text style={styles.rowSub}>
                  {lang === 'hi' ? 'Abhi: Hinglish · Badalne ke liye dabao.' : 'Currently: English · Tap to change.'}
                </Text>
              </View>
              <PillButton label={s.pfLangBtn} small variant="ghost" onPress={() => goTo('language')} />
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="notifications-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.pfNotifT}</Text>
                <Text style={styles.rowSub}>
                  {notifPermOff ? s.ntPermOff : s.pfNotifS}
                </Text>
              </View>
              <PillButton label={s.pfOpen} small variant="ghost" onPress={() => goTo('notifications')} />
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons name="help-circle-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.pfSupportT}</Text>
                <Text style={styles.rowSub}>{s.pfSupportS}</Text>
              </View>
              <PillButton label={s.pfSupportBtn} small variant="ghost" onPress={() => goTo('support')} />
            </View>
            <View style={[styles.row, { borderBottomWidth: 0 }]}>
              <View style={styles.rowIcon}>
                <Ionicons name="key-outline" size={19} color={c.teal700} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{s.pfPassT}</Text>
                <Text style={styles.rowSub}>{s.pfPassS}</Text>
              </View>
              <PillButton
                label={s.pfPassOpen}
                small
                variant="ghost"
                onPress={() => setShowPass((v) => !v)}
              />
            </View>
            {resetNote ? <Text style={styles.okNote}>{resetNote}</Text> : null}
          </Card>

          {/* Change password — old + new password, no reset link as
              the main flow. The "Forget password" link under the old
              password sends the reset email instead. */}
          {showPass ? (
            <Card>
              <Text style={[t.cardBody, { marginBottom: 12 }]}>
                {s.pfPassS}
              </Text>
              <Input
                value={oldPass}
                onChangeText={setOldPass}
                placeholder={s.pfPassOldPh}
                secureTextEntry
              />
              <Pressable
                onPress={() => void sendResetLink()}
                disabled={resetBusy}
                accessibilityRole="button"
                style={({ pressed }) => [styles.forgotBtn, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.forgotLink}>{s.pfPassForgot}</Text>
              </Pressable>
              {resetNote ? <Text style={styles.okNote}>{resetNote}</Text> : null}
              <Input
                value={newPass}
                onChangeText={setNewPass}
                placeholder={s.pfPassNewPh}
                secureTextEntry
                style={{ marginTop: 10 }}
              />
              <View style={{ marginTop: 12 }}>
                <PillButton
                  label={s.pfPassChangeBtn}
                  variant="primary"
                  block
                  onPress={() => void changePass()}
                  disabled={!oldPass || !newPass || passBusy}
                  busy={passBusy}
                />
              </View>
              {passNote ? <Text style={styles.okNote}>{passNote}</Text> : null}
            </Card>
          ) : null}

          {/* Points & badges — real server totals */}
          <Card>
            <View style={styles.cardHead}>
              <View style={styles.rowIcon}>
                <Ionicons name="trophy-outline" size={19} color={c.bronze} />
              </View>
              <Text style={[t.cardTitle, { flex: 1 }]}>{s.pfPoints}</Text>
            </View>
            <View style={styles.pointsRow}>
              <Ionicons name="star" size={22} color={c.bronze} />
              <Text style={styles.pointsValue}>{rewards ? rewards.total : '—'}</Text>
              <Text style={styles.pointsLabel}>points</Text>
            </View>
            {rewards && rewards.badges.length > 0 ? (
              <View style={styles.badgeRow}>
                <Ionicons name="ribbon-outline" size={17} color={c.teal700} />
                <Text style={[t.cardBody, { flex: 1 }]}>{rewards.badges[0].title}</Text>
              </View>
            ) : rewards ? (
              <Text style={[t.cardBody, { marginTop: 8 }]}>{s.pfNoBadges}</Text>
            ) : null}
            <Text style={[t.cardBody, { marginTop: 8 }]}>{s.pfPointsNote}</Text>
          </Card>

          {/* Log out — soft button, red text */}
          <Pressable
            onPress={async () => {
              if (loggingOut) return;
              setLoggingOut(true);
              try {
                await onLogout();
              } finally {
                setLoggingOut(false);
              }
            }}
            disabled={loggingOut}
            style={({ pressed }) => [
              styles.logoutBtn,
              (loggingOut || pressed) && styles.logoutBtnDisabled,
            ]}
            accessibilityRole="button"
          >
            {loggingOut ? (
              <ActivityIndicator color={c.red} />
            ) : (
              <View style={styles.btnInner}>
                <Ionicons name="log-out-outline" size={19} color={c.red} />
                <Text style={styles.logoutText}>{s.pfLogout}</Text>
              </View>
            )}
          </Pressable>

          {/* Account delete — a VISIBLE button next to Log out, not a
              tiny note. The user (2026-11-22) only saw Log out and
              asked where permanent delete is — it was hidden behind
              a small muted text link. Tapping opens the real
              export + password-confirm delete section below. */}
          <Pressable
            onPress={() => setShowDelete((v) => !v)}
            style={({ pressed }) => [
              styles.logoutBtn,
              styles.deleteBtn,
              pressed && styles.logoutBtnDisabled,
            ]}
            accessibilityRole="button"
          >
            <View style={styles.btnInner}>
              <Ionicons name="trash-outline" size={19} color={c.red} />
              <Text style={styles.deleteBtnText}>{s.pfDeleteOpen}</Text>
            </View>
          </Pressable>
          {showDelete ? (
            <Card>
              <Text style={[t.cardBody, { marginBottom: 12 }]}>
                {s.pfDeleteHint}
              </Text>
              <PillButton
                label={s.pfExportBtn}
                variant="ghost"
                block
                onPress={() => void exportData()}
                disabled={exportBusy}
                busy={exportBusy}
              />
              {exportNote ? <Text style={styles.okNote}>{exportNote}</Text> : null}
              <Input
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder={s.password}
                secureTextEntry
                style={{ marginTop: 8 }}
              />
              <PillButton
                label={s.pfDeleteBtn}
                variant="soft"
                block
                onPress={() => void deleteAccount()}
                disabled={!deletePassword || deleteBusy}
                busy={deleteBusy}
              />
              {deleteNote ? <Text style={styles.okNote}>{deleteNote}</Text> : null}
            </Card>
          ) : null}

          <TutorialVideo
            url={HOW_TO_USE_VIDEO_URL}
            title={s.pfHowToT}
            note={s.pfHowToS}
          />
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    identityCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.white,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 22,
      padding: 18,
      marginBottom: 14,
      shadowColor: '#071321',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: c.teal100,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    themeHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
    pointsValue: { fontFamily: 'PlusJakartaSans', fontSize: 30, fontWeight: '800', color: c.ink },
    pointsLabel: { fontFamily: 'PlusJakartaSans', fontSize: 14, fontWeight: '700', color: c.muted },
    badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
    btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    forgotBtn: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 12 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 13,
      minHeight: 60,
      borderBottomWidth: 1,
      borderBottomColor: c.line,
    },
    columnRow: { flexDirection: 'column', alignItems: 'stretch' },
    sectionLabel: {
      fontFamily: 'PlusJakartaSans',
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      color: c.muted,
      marginTop: 18,
      marginBottom: 2,
    },
    rowText: { flex: 1 },
    rowLabel: { fontFamily: 'PlusJakartaSans', fontSize: 14.5, fontWeight: '700', color: c.ink },
    rowSub: { fontFamily: 'PlusJakartaSans', fontSize: 12.5, color: c.muted, lineHeight: 18, marginTop: 2 },
    honestNote: { fontFamily: 'PlusJakartaSans', fontSize: 12.5, color: c.muted, lineHeight: 18, marginTop: 8 },
    okNote: { fontFamily: 'PlusJakartaSans', fontSize: 13, fontWeight: '700', color: c.teal500, marginTop: 8, lineHeight: 18 },
    forgotLink: {
      fontFamily: 'PlusJakartaSans',
      fontSize: 13,
      fontWeight: '700',
      color: c.teal700,
      textAlign: 'left',
    },
    logoutBtn: {
      backgroundColor: c.white,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 16,
      marginBottom: 12,
    },
    logoutBtnDisabled: { opacity: 0.55 },
    logoutText: { fontFamily: 'PlusJakartaSans', fontSize: 15, fontWeight: '800', color: c.red },
    deleteBtn: { marginTop: 0, borderColor: c.red, backgroundColor: c.missedBg },
    deleteBtnText: { fontFamily: 'PlusJakartaSans', fontSize: 15, fontWeight: '800', color: c.red },
  });
