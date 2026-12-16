/**
 * Login screen (batch 1, reference image 08) — Madinah hero header,
 * segmented Log in / Create account tabs, email + password, tint
 * note. No social login, no remember-me (not in the API contract).
 * Logic UNCHANGED from the verified
 * Phase 1 flow: login() from api.ts (CSRF + manual cookie jar).
 *
 * "Password bhool gaye?" opens a real reset flow in this same screen:
 * POST /api/auth/forgot-password (see api/src/routes/auth.ts) and the
 * server's own reply is shown verbatim — no fake "sent" claim. The
 * reset link itself goes to the user's email and opens the web app,
 * where the token is redeemed (POST /api/auth/reset-password).
 *
 * After a successful login the notification-permission prompt is
 * shown (in-app explanation, then the system dialog) — but only when
 * the OS dialog can still be shown and this user has never been
 * asked before (see src/lib/notificationPrompt.ts). When permission
 * is blocked so the dialog cannot appear again, the Settings card
 * is shown instead. It never blocks login and is never re-asked.
 */
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import type { ScreenProps } from '../lib/nav';
import { apiFetch, login, type AuthUser } from '../lib/api';
import {
  allowNotificationsAfterAuth,
  isNotificationPermissionBlocked,
  openNotificationSettingsAfterAuth,
  shouldAskNotificationPermission,
  skipNotificationsAfterAuth,
} from '../lib/notificationPrompt';
import { stringsFor } from '../lib/strings';
import { F, S, makeT, makeL, type Palette } from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { Ionicons } from '@expo/vector-icons';
import { Card, PillButton, SegmentedControl } from '../components/ui';
import { BrandHero, PrimaryButton } from '../components/premium';

type Mode = 'login' | 'reset';

export default function LoginScreen({ lang, goTo, onLoginSuccess }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const s = stringsFor(lang);
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState<string | null>(null);
  // Post-login notification prompt: the signed-in user, held here
  // until they answer the prompt (allow / not now) — only shown
  // when the OS dialog can still be shown and this user has
  // never been asked before (see src/lib/notificationPrompt.ts).
  const [pendingUser, setPendingUser] = useState<AuthUser | null>(null);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  // Blocked state: permission denied and the OS dialog will not
  // appear again — show the Settings card (open Settings / not
  // now) instead of the ask card, once per user.
  const [showNotifBlocked, setShowNotifBlocked] = useState(false);
  const [promptBusy, setPromptBusy] = useState(false);
  // When the keyboard opens over the password field, scroll the form
  // so the field stays visible (same fix as Signup, 2026-11-22).
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  function scrollPasswordIntoView() {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  }

  async function submitLogin() {
    if (busy) return;
    setError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError(s.requestFailed);
      return;
    }
    setBusy(true);
    try {
      const user = await login(cleanEmail, password);
      setPassword('');
      // Ask for notification permission right after login — but only
      // when the OS dialog can still be shown and this user has not
      // been asked / denied before. When permission is blocked (the
      // dialog will not appear again), show the Settings card
      // instead. Otherwise go straight in; the prompt must never
      // block or repeat.
      if (await shouldAskNotificationPermission(user.id)) {
        setPendingUser(user);
        setShowNotifPrompt(true);
      } else if (await isNotificationPermissionBlocked(user.id)) {
        setPendingUser(user);
        setShowNotifBlocked(true);
      } else {
        onLoginSuccess(user);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : s.requestFailed);
    } finally {
      setBusy(false);
    }
  }

  async function allowNotifications() {
    if (!pendingUser || promptBusy) return;
    setPromptBusy(true);
    await allowNotificationsAfterAuth(pendingUser.id);
    setPromptBusy(false);
    onLoginSuccess(pendingUser);
  }

  async function skipNotifications() {
    if (!pendingUser || promptBusy) return;
    setPromptBusy(true);
    await skipNotificationsAfterAuth(pendingUser.id);
    setPromptBusy(false);
    onLoginSuccess(pendingUser);
  }

  async function openNotifSettings() {
    if (!pendingUser || promptBusy) return;
    setPromptBusy(true);
    await openNotificationSettingsAfterAuth(pendingUser.id);
    setPromptBusy(false);
    onLoginSuccess(pendingUser);
  }

  async function submitReset() {
    if (busy) return;
    setError(null);
    setResetSent(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(s.requestFailed);
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        sent?: boolean;
        message?: string;
        error?: string;
      };
      if (!response.ok || !data.sent) {
        throw new Error(
          typeof data.error === 'string' && data.error.length > 0
            ? data.error
            : s.requestFailed,
        );
      }
      // The server's own words, verbatim — it answers the same way
      // whether or not the email exists (no account enumeration).
      setResetSent(
        typeof data.message === 'string' && data.message.length > 0
          ? data.message
          : s.requestFailed,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : s.requestFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={l.scrollNoNav}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <BrandHero height={170} />
      <Text style={styles.welcome}>
        {mode === 'reset' ? s.resetTitle : s.loginWelcome}
      </Text>
      <Text style={styles.sub}>{mode === 'reset' ? s.resetSub : s.loginSub}</Text>

      {showNotifPrompt && pendingUser ? (
        <Card>
          <Text style={t.cardTitle}>{s.notifPromptT}</Text>
          <Text style={[t.cardBody, { marginTop: 6 }]}>{s.notifPromptB}</Text>
          <View style={{ marginTop: 14 }}>
            <PillButton
              label={s.notifPromptAllow}
              onPress={() => void allowNotifications()}
              disabled={promptBusy}
              busy={promptBusy}
              block
            />
          </View>
          <View style={{ marginTop: 10 }}>
            <PillButton
              label={s.notifPromptLater}
              variant="ghost"
              onPress={() => void skipNotifications()}
              disabled={promptBusy}
              block
            />
          </View>
        </Card>
      ) : showNotifBlocked && pendingUser ? (
        <Card>
          <Text style={t.cardTitle}>{s.notifBlockedT}</Text>
          <Text style={[t.cardBody, { marginTop: 6 }]}>{s.notifBlockedB}</Text>
          <View style={{ marginTop: 14 }}>
            <PillButton
              label={s.notifBlockedOpen}
              onPress={() => void openNotifSettings()}
              disabled={promptBusy}
              busy={promptBusy}
              block
            />
          </View>
          <View style={{ marginTop: 10 }}>
            <PillButton
              label={s.notifPromptLater}
              variant="ghost"
              onPress={() => void skipNotifications()}
              disabled={promptBusy}
              block
            />
          </View>
        </Card>
      ) : mode === 'login' ? (
        <>
          <SegmentedControl
            options={[
              { label: s.loginTab, value: 'login' },
              { label: s.signupTab, value: 'signup' },
            ]}
            value="login"
            onChange={(v) => {
              if (v === 'signup') goTo('signup');
            }}
          />

          <Text style={t.label}>{s.email}</Text>
          <View style={styles.inputRow}>
            <Ionicons name="mail-outline" size={19} color={c.muted} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder={s.emailPlaceholder}
              placeholderTextColor={c.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!busy}
            />
          </View>
          <Text style={t.label}>{s.password}</Text>
          <View style={styles.inputRow}>
            <Ionicons name="lock-closed-outline" size={19} color={c.muted} />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={c.muted}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              editable={!busy}
              onFocus={scrollPasswordIntoView}
              onSubmitEditing={submitLogin}
            />
            <Pressable
              onPress={() => setShowPassword((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? s.hide : s.show}
              style={styles.eyeBtn}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={21}
                color={c.muted}
              />
            </Pressable>
          </View>

          {error ? <Text style={t.error}>{error}</Text> : null}

          <View style={{ marginTop: 20 }}>
            <PrimaryButton
              label={`${s.loginBtn} →`}
              onPress={submitLogin}
              disabled={busy}
              busy={busy}
              block
            />
          </View>
          {busy ? <Text style={t.note}>{s.loggingIn}</Text> : null}

          <Pressable
            onPress={() => {
              setMode('reset');
              setError(null);
              setResetSent(null);
            }}
            accessibilityRole="button"
            style={styles.forgotWrap}
          >
            <Text style={styles.forgot}>{s.forgot}</Text>
          </Pressable>

          <Card style={styles.noteCard}>
            <Text style={styles.noteText}>{s.loginNote}</Text>
          </Card>
        </>
      ) : (
        <>
          <Text style={t.label}>{s.email}</Text>
          <View style={styles.inputRow}>
            <Ionicons name="mail-outline" size={19} color={c.muted} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder={s.emailPlaceholder}
              placeholderTextColor={c.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!busy}
            />
          </View>

          {error ? <Text style={t.error}>{error}</Text> : null}
          {resetSent ? (
            <Card style={styles.noteCard}>
              <Text style={styles.noteText}>{resetSent}</Text>
            </Card>
          ) : null}

          <View style={{ marginTop: 20 }}>
            <PrimaryButton
              label={`${s.resetBtn} →`}
              onPress={submitReset}
              disabled={busy}
              busy={busy}
              block
            />
          </View>
          {busy ? <Text style={t.note}>{s.resetSending}</Text> : null}

          <Pressable
            onPress={() => {
              setMode('login');
              setError(null);
              setResetSent(null);
            }}
            accessibilityRole="button"
            style={styles.forgotWrap}
          >
            <Text style={styles.forgot}>{s.resetBack}</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  welcome: {
    fontFamily: F.sans,
    fontSize: 26,
    fontWeight: '800',
    color: c.ink,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 4,
  },
  sub: {
    fontFamily: F.sans,
    fontSize: 14,
    color: c.muted,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 6,
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    minHeight: S.touchSm,
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  forgot: {
    fontFamily: F.sans,
    fontSize: 14,
    fontWeight: '800',
    color: c.goldDeep,
  },
  noteCard: { backgroundColor: c.tint, borderColor: c.tint, marginBottom: 0 },
  noteText: {
    fontFamily: F.sans,
    fontSize: 13,
    lineHeight: 21,
    color: c.peachInk,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: S.radiusSm,
    paddingLeft: 16,
    paddingRight: 6,
    marginBottom: 14,
    minHeight: 52,
  },
  input: {
    flex: 1,
    fontFamily: F.sans,
    paddingVertical: 13,
    fontSize: 15,
    color: c.ink,
    minHeight: 52,
  },
  eyeBtn: {
    width: S.touchSm,
    height: S.touchSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
