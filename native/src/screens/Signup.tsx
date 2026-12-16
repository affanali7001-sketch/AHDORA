/**
 * Signup screen (batch 1, reference image 07) — Madinah hero header,
 * name/email/password/confirm, required Terms & Privacy checkbox
 * (UI gate only; the API contract is unchanged and nothing extra is
 * sent). No phone field, no Google/Apple buttons. Real account
 * creation against the live API.
 * Mirrors Login.tsx: calls signup() from api.ts (CSRF + manual
 * cookie jar), surfaces the server's error message. The server
 * requires name 2–60 chars and password 12–128 chars, so the
 * form says so upfront and validates client-side. On success the
 * user is logged in immediately and routed to onboarding.
 *
 * After a successful signup the notification-permission prompt is
 * shown (in-app explanation, then the system dialog) — but only when
 * the OS dialog can still be shown and this user has never been
 * asked before (see src/lib/notificationPrompt.ts). When permission
 * is blocked so the dialog cannot appear again, the Settings card
 * is shown instead. It never blocks signup and is never re-asked.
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
import { signup, type AuthUser } from '../lib/api';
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
import { Card, Checkbox, PillButton } from '../components/ui';
import { BrandHero, PrimaryButton } from '../components/premium';

export default function SignupScreen({ lang, goTo, onLoginSuccess }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const s = stringsFor(lang);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  // Terms & Privacy agreement — required before the API is called.
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Post-signup notification prompt — same rule as Login: the new
  // user is held here until they answer (allow / not now), only
  // when the OS dialog can still be shown and this user has
  // never been asked before (see src/lib/notificationPrompt.ts).
  const [pendingUser, setPendingUser] = useState<AuthUser | null>(null);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  // Blocked state: permission denied and the OS dialog will not
  // appear again — show the Settings card (open Settings / not
  // now) instead of the ask card, once per user.
  const [showNotifBlocked, setShowNotifBlocked] = useState(false);
  const [promptBusy, setPromptBusy] = useState(false);
  // When the keyboard opens over the password fields, scroll the
  // form so the focused field stays visible (the user reported the
  // password field hiding behind the keyboard, 2026-11-22).
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  function scrollPasswordIntoView() {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  }

  async function submit() {
    if (busy) return;
    setError(null);
    setNotice(null);
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2) {
      setError(s.fullName);
      return;
    }
    if (!cleanEmail || !password) {
      setError(s.requestFailed);
      return;
    }
    if (password.length < 12) {
      setError(s.passwordHint);
      return;
    }
    // Confirmation password: the password is entered twice at signup
    // (the user asked where the confirmation is, 2026-11-22) and
    // both entries must match, so a typo cannot lock the user out.
    if (password !== confirmPassword) {
      setError(s.passwordsNoMatch);
      return;
    }
    if (!agreedToTerms) {
      setError(
        lang === 'hi'
          ? 'Aage badhne ke liye Terms & Privacy Policy se agree karna zaroori hai.'
          : 'Please agree to the Terms & Privacy Policy to continue.',
      );
      return;
    }
    setBusy(true);
    try {
      const result = await signup(cleanName, cleanEmail, password);
      setPassword('');
      setConfirmPassword('');
      if (result.notice) setNotice(result.notice);
      // Ask for notification permission right after signup — but
      // only when the OS dialog can still be shown and this user has
      // not been asked / denied before. When permission is blocked
      // (the dialog will not appear again), show the Settings card
      // instead. Otherwise go straight in; the prompt must never
      // block or repeat.
      if (await shouldAskNotificationPermission(result.user.id)) {
        setPendingUser(result.user);
        setShowNotifPrompt(true);
      } else if (await isNotificationPermissionBlocked(result.user.id)) {
        setPendingUser(result.user);
        setShowNotifBlocked(true);
      } else {
        onLoginSuccess(result.user);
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
      <Text style={styles.title}>{s.signupTitle}</Text>
      <Text style={styles.sub}>{s.signupSub}</Text>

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
      ) : (
        <>
          <Text style={t.label}>{s.fullName}</Text>
      <View style={styles.inputRow}>
        <Ionicons name="person-outline" size={19} color={c.muted} />
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder={s.namePlaceholder}
          placeholderTextColor={c.muted}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="name"
          editable={!busy}
        />
      </View>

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
          placeholder="••••••••••••"
          placeholderTextColor={c.muted}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password-new"
          editable={!busy}
          onFocus={scrollPasswordIntoView}
          onSubmitEditing={submit}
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
      <Text style={t.note}>{s.passwordHint}</Text>

      <Text style={t.label}>{s.confirmPassword}</Text>
      <View style={styles.inputRow}>
        <Ionicons name="lock-closed-outline" size={19} color={c.muted} />
        <TextInput
          style={styles.input}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="••••••••••••"
          placeholderTextColor={c.muted}
          secureTextEntry={!showConfirmPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password-new"
          editable={!busy}
          onFocus={scrollPasswordIntoView}
          onSubmitEditing={submit}
        />
        <Pressable
          onPress={() => setShowConfirmPassword((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={showConfirmPassword ? s.hide : s.show}
          style={styles.eyeBtn}
        >
          <Ionicons
            name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
            size={21}
            color={c.muted}
          />
        </Pressable>
      </View>

      <Checkbox
        checked={agreedToTerms}
        onChange={setAgreedToTerms}
        disabled={busy}
        label={
          lang === 'hi'
            ? 'Mujhe Terms & Privacy Policy manzoor hai'
            : 'I agree to the Terms & Privacy Policy'
        }
      />

      {error ? <Text style={t.error}>{error}</Text> : null}
      {notice ? <Text style={t.note}>{notice}</Text> : null}

      <View style={{ marginTop: 14 }}>
        <PrimaryButton
          label={`${s.createAccount} →`}
          onPress={submit}
          disabled={busy}
          busy={busy}
          block
        />
      </View>
      {busy ? <Text style={t.note}>{s.creatingAccount}</Text> : null}

      <Pressable
        onPress={() => goTo('login')}
        accessibilityRole="button"
        style={styles.loginLinkWrap}
      >
        <Text style={styles.loginLink}>{s.alreadyHaveAccount}</Text>
      </Pressable>
        </>
      )}
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  title: {
    fontFamily: F.sans,
    fontSize: 26,
    fontWeight: '800',
    color: c.ink,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  sub: {
    fontFamily: F.sans,
    fontSize: 14,
    color: c.muted,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 6,
    marginBottom: 22,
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
  loginLinkWrap: {
    minHeight: S.touchSm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  loginLink: {
    fontFamily: F.sans,
    fontSize: 14,
    fontWeight: '700',
    color: c.goldDeep,
    textAlign: 'center',
  },
});
