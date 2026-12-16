/**
 * AppBlock — REAL app blocking (native Android, real APK only).
 *
 * Controls the AHDORA blocker:
 *  - The three permissions the blocker needs (Accessibility service,
 *    Usage Access, "Display over other apps") with buttons that open
 *    the exact Android Settings screens to grant them.
 *  - Master on/off, prayer-time blocking (all apps until "Haan, maine
 *    namaz padh li"), sleep blocking (only the apps the user picks,
 *    after a 5-minute warning), and a YouTube exemption.
 *  - An app picker (launchable apps from the phone) for sleep blocking.
 *
 * The native side is an Accessibility Service (AhdoraBlockService) plus
 * the AhdoraBlock inline module; both share SharedPreferences
 * ("ahdora_block"). The service enforces blocking even when the app
 * is closed. Calls and emergency are never blocked.
 *
 * In Expo Go the native module does not exist — this screen says so
 * plainly instead of pretending to block.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ScreenProps } from '../lib/nav';
import { stringsFor } from '../lib/strings';
import { Ionicons } from '@expo/vector-icons';
import { makeT, makeL, type Palette } from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { Card, EmptyState, PillButton, SectionTitle, Switch } from '../components/ui';
import {
  confirmPrayer,
  DEFAULT_APP_BLOCK_CONFIG,
  getAppBlockStatus,
  getInstalledApps,
  isAppBlockAvailable,
  loadAppBlockConfig,
  normalizeHHmm,
  openAccessibilitySettings,
  openOverlaySettings,
  openUsageAccessSettings,
  saveAppBlockConfig,
  syncScheduleFromServer,
  type AppBlockConfig,
  type AppBlockStatus,
  type InstalledApp,
} from '../lib/appBlock';

function toMinutes(hhmm: string | null): number | null {
  if (!hhmm) return null;
  const m = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function todayKey(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

/** The prayer whose lock window covers right now, or null. */
function currentPrayerLock(config: AppBlockConfig, now: Date): string | null {
  if (!config.blocking_enabled || !config.prayer_block_enabled) return null;
  if (config.prayer_times.length === 0) return null;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const today = todayKey(now);
  for (let i = 0; i < config.prayer_times.length; i++) {
    const name = config.prayer_names[i] ?? 'Namaz';
    if (config.prayed[name] === today) continue;
    const start = toMinutes(normalizeHHmm(config.prayer_times[i]));
    if (start === null) continue;
    const end = start + (config.prayer_grace_min || 30);
    if (nowMin >= start && nowMin < end) return name;
  }
  return null;
}

/** Minutes until sleep starts (0..1439), or null when not applicable. */
function minutesUntilSleep(config: AppBlockConfig, now: Date): number | null {
  if (!config.blocking_enabled || !config.sleep_block_enabled) return null;
  const start = toMinutes(normalizeHHmm(config.sleep_start));
  if (start === null) return null;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const diff = (start - nowMin + 1440) % 1440;
  return diff;
}

function PermRow({
  icon,
  title,
  sub,
  granted,
  grantedLabel,
  notGrantedLabel,
  openLabel,
  onOpen,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub: string;
  granted: boolean;
  grantedLabel: string;
  notGrantedLabel: string;
  openLabel: string;
  onOpen: () => void;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <View style={styles.permRow}>
      <View style={styles.permIcon}>
        <Ionicons name={icon} size={20} color={granted ? c.teal700 : c.amber} />
      </View>
      <View style={styles.permText}>
        <Text style={styles.permTitle}>{title}</Text>
        <Text style={styles.permSub}>{sub}</Text>
        <View style={styles.permStateRow}>
          <Ionicons
            name={granted ? 'checkmark-circle' : 'close-circle'}
            size={15}
            color={granted ? c.teal500 : c.red}
          />
          <Text style={[styles.permState, granted ? styles.permOk : styles.permBad]}>
            {granted ? grantedLabel : notGrantedLabel}
          </Text>
        </View>
      </View>
      {!granted ? (
        <PillButton label={openLabel} onPress={onOpen} variant="peach" small />
      ) : null}
    </View>
  );
}

export default function AppBlockScreen({ lang, goTo }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const s = stringsFor(lang);
  const available = isAppBlockAvailable();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<AppBlockStatus | null>(null);
  const [config, setConfig] = useState<AppBlockConfig>({ ...DEFAULT_APP_BLOCK_CONFIG });
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [unlockedMsg, setUnlockedMsg] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Tick so the prayer-lock card / sleep warning appear when their time comes.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    if (!available) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const [cfg, st, installed] = await Promise.all([
        loadAppBlockConfig(),
        getAppBlockStatus(),
        getInstalledApps(),
      ]);
      let merged = cfg ?? { ...DEFAULT_APP_BLOCK_CONFIG };
      // Pull today's prayer times + sleep window from the server so the
      // service can enforce blocking even when the app is closed.
      const synced = await syncScheduleFromServer(merged);
      if (synced) merged = synced;
      if (!mounted.current) return;
      setConfig(merged);
      setStatus(st);
      setApps(installed ?? []);
    } catch {
      if (mounted.current) setErrorMsg(s.errorGeneric);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [available, s.errorGeneric]);

  useEffect(() => {
    void load();
  }, [load]);

  // The permission buttons open Android Settings, where the user
  // grants the permission and comes back. Before this, the screen
  // kept showing the OLD status (e.g. "not granted") until the
  // user tapped Refresh by hand — it looked as if granting had
  // done nothing. Re-check permissions and re-sync the config
  // every time the app comes back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => sub.remove();
  }, [load]);

  const lockedPrayer = useMemo(() => currentPrayerLock(config, now), [config, now]);
  const sleepIn = useMemo(() => minutesUntilSleep(config, now), [config, now]);
  const sleepWarning = sleepIn !== null && sleepIn > 0 && sleepIn <= 5;
  /** A Focus session is running right now (and its end is still ahead). */
  const studyActiveNow = useMemo(() => {
    if (!config.study_active || !config.study_end) return false;
    const end = new Date(config.study_end).getTime();
    return Number.isFinite(end) && end > now.getTime();
  }, [config.study_active, config.study_end, now]);

  const blockedSet = useMemo(() => new Set(config.blocked_packages), [config.blocked_packages]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? apps.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            a.packageName.toLowerCase().includes(q)
        )
      : apps;
    // No cap: the list used to be sliced to 120, which silently cut
    // off the tail of the alphabet on a phone with many apps — X /
    // Twitter (and anything after it) could never appear, search or
    // no search. The list is searchable and scrollable, so every
    // installed app is reachable now.
    return list;
  }, [apps, query]);

  function toggleBlocked(pkg: string) {
    setSavedMsg(null);
    setConfig((c) => {
      const set = new Set(c.blocked_packages);
      if (set.has(pkg)) set.delete(pkg);
      else set.add(pkg);
      return { ...c, blocked_packages: [...set] };
    });
  }

  /** Select every installed app at once (the list already excludes
      AHDORA itself and calls / emergency, so selecting all is
      safe) — the user asked not to tap every app one by one. */
  function selectAllApps() {
    setSavedMsg(null);
    setConfig((c) => ({
      ...c,
      blocked_packages: apps.map((a) => a.packageName),
    }));
  }

  function deselectAllApps() {
    setSavedMsg(null);
    setConfig((c) => ({ ...c, blocked_packages: [] }));
  }

  async function onSave() {
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    const synced = await syncScheduleFromServer(config);
    const toSave = synced ?? config;
    const ok = await saveAppBlockConfig(toSave);
    if (ok) {
      setConfig(toSave);
      setSavedMsg(s.abSaved);
      // Keep the permission rows truthful after a save (the user
      // may have granted something in Settings just before this).
      const st = await getAppBlockStatus();
      if (st) setStatus(st);
    } else {
      setErrorMsg(s.abSaveFailed);
    }
    setSaving(false);
  }

  async function onUnlock() {
    if (!lockedPrayer) return;
    const ok = await confirmPrayer(lockedPrayer);
    if (!ok) {
      setErrorMsg(s.abSaveFailed);
      return;
    }
    setUnlockedMsg(s.abUnlocked);
    const cfg = await loadAppBlockConfig();
    if (cfg) setConfig(cfg);
  }

  if (loading) {
    return (
      <View style={[l.safe, styles.center]}>
        <ActivityIndicator size="large" color={c.teal} />
        <Text style={t.sub}>{s.loading}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      <Pressable
        onPress={() => goTo('dashboard')}
        accessibilityRole="button"
        accessibilityLabel={s.back}
        style={({ pressed }) => [styles.backRow, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name="chevron-back" size={20} color={c.teal700} />
        <Text style={styles.back}>{s.back}</Text>
      </Pressable>
      <Text style={t.title}>{s.abTitle}</Text>
      <Text style={t.sub}>{s.abSub}</Text>

      {!available ? (
        <Card style={styles.warnCard}>
          <Text style={styles.warnText}>{s.abNotAvailable}</Text>
        </Card>
      ) : (
        <>
          {errorMsg ? <Text style={t.error}>{errorMsg}</Text> : null}
          {savedMsg ? <Text style={styles.savedText}>{savedMsg}</Text> : null}

          {lockedPrayer ? (
            <Card style={styles.lockCard}>
              <Text style={styles.lockTitle}>{s.abCurrentPrayer}</Text>
              <Text style={styles.lockBody}>
                {lockedPrayer} — {s.abCurrentPrayerSub}
              </Text>
              <PillButton label={s.abUnlock} onPress={onUnlock} variant="primary" block />
              {unlockedMsg ? <Text style={styles.savedText}>{unlockedMsg}</Text> : null}
            </Card>
          ) : null}

          {sleepWarning ? (
            <Card style={styles.warnCard}>
              <Text style={styles.warnText}>
                {s.abSleepTitle} — {sleepIn} min
              </Text>
              <Text style={styles.warnSub}>{s.abSleepSub}</Text>
            </Card>
          ) : null}

          {/* Master status — the real service state, reference p20 */}
          <View style={[styles.statusCard, config.blocking_enabled && styles.statusCardOn]}>
            <View style={styles.statusIcon}>
              <Ionicons
                name={config.blocking_enabled ? 'shield-checkmark' : 'shield-outline'}
                size={26}
                color={config.blocking_enabled ? c.gold : c.muted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statusTitle, config.blocking_enabled && styles.statusTitleOn]}>
                {s.abMaster} — {config.blocking_enabled ? 'ON' : 'OFF'}
              </Text>
              <Text style={[styles.statusSub, config.blocking_enabled && styles.statusSubOn]}>
                {s.abMasterSub}
              </Text>
            </View>
            <Switch
              value={config.blocking_enabled}
              onValueChange={(v) => {
                setSavedMsg(null);
                setConfig((cfg) => ({ ...cfg, blocking_enabled: v }));
              }}
            />
          </View>

          <SectionTitle title={s.abPermissionsTitle} />
          <Card>
            <PermRow
              icon="accessibility-outline"
              title={s.abPermAccessibility}
              sub={s.abPermAccessibilitySub}
              granted={status?.accessibility === true}
              grantedLabel={s.abGranted}
              notGrantedLabel={s.abNotGranted}
              openLabel={s.abOpenSettings}
              onOpen={() => {
                openAccessibilitySettings();
              }}
            />
            <View style={styles.divider} />
            <PermRow
              icon="bar-chart-outline"
              title={s.abPermUsage}
              sub={s.abPermUsageSub}
              granted={status?.usageAccess === true}
              grantedLabel={s.abGranted}
              notGrantedLabel={s.abNotGranted}
              openLabel={s.abOpenSettings}
              onOpen={() => {
                openUsageAccessSettings();
              }}
            />
            <View style={styles.divider} />
            <PermRow
              icon="layers-outline"
              title={s.abPermOverlay}
              sub={s.abPermOverlaySub}
              granted={status?.overlay === true}
              grantedLabel={s.abGranted}
              notGrantedLabel={s.abNotGranted}
              openLabel={s.abOpenSettings}
              onOpen={() => {
                openOverlaySettings();
              }}
            />
            <PillButton
              label={s.abRefresh}
              onPress={() => void load()}
              variant="ghost"
              small
              style={{ marginTop: 12 }}
            />
          </Card>

          <SectionTitle title={s.abPrayerTitle} />
          <Card>
            <Text style={t.cardBody}>{s.abPrayerSub}</Text>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleLabel}>
                  {config.prayer_block_enabled ? s.abPrayerOn : s.abPrayerOff}
                </Text>
              </View>
              <Switch
                value={config.prayer_block_enabled}
                onValueChange={(v) => {
                  setSavedMsg(null);
                  setConfig((c) => ({
                    ...c,
                    prayer_block_enabled: v,
                    // Turning a sub-block on must also turn the
                    // master on — otherwise the toggle silently does
                    // nothing (the service only enforces when the
                    // master is on).
                    blocking_enabled: v ? true : c.blocking_enabled,
                  }));
                }}
              />
            </View>
            <Text style={styles.miniLabel}>{s.abPrayerTimes}</Text>
            {config.prayer_times.length > 0 ? (
              config.prayer_times.map((t, i) => (
                <Text key={`${config.prayer_names[i] ?? i}-${t}`} style={styles.timeRow}>
                  {config.prayer_names[i] ?? 'Namaz'} — {t}
                </Text>
              ))
            ) : (
              <Text style={t.cardBody}>{s.abPrayerTimesMissing}</Text>
            )}
          </Card>

          <SectionTitle title={s.abSleepTitle} />
          <Card>
            <Text style={t.cardBody}>{s.abSleepSub}</Text>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleLabel}>
                  {config.sleep_block_enabled ? s.abSleepOn : s.abSleepOff}
                </Text>
              </View>
              <Switch
                value={config.sleep_block_enabled}
                onValueChange={(v) => {
                  setSavedMsg(null);
                  setConfig((c) => ({
                    ...c,
                    sleep_block_enabled: v,
                    blocking_enabled: v ? true : c.blocking_enabled,
                  }));
                }}
              />
            </View>
            <Text style={styles.miniLabel}>{s.abSleepWindow}</Text>
            {config.sleep_start && config.sleep_end ? (
              <Text style={styles.timeRow}>
                {config.sleep_start} — {config.sleep_end}
              </Text>
            ) : (
              <Text style={t.cardBody}>{s.abSleepWindowMissing}</Text>
            )}
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleLabel}>{s.abYoutube}</Text>
                <Text style={styles.toggleSub}>{s.abYoutubeSub}</Text>
              </View>
              <Switch
                value={config.youtube_allowed}
                onValueChange={(v) => {
                  setSavedMsg(null);
                  setConfig((c) => ({ ...c, youtube_allowed: v }));
                }}
              />
            </View>
          </Card>

          <SectionTitle title={s.abStudyTitle} />
          <Card>
            <Text style={t.cardBody}>{s.abStudySub}</Text>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleLabel}>
                  {config.study_block_enabled ? s.abStudyOn : s.abStudyOff}
                </Text>
              </View>
              <Switch
                value={config.study_block_enabled}
                onValueChange={(v) => {
                  setSavedMsg(null);
                  setConfig((c) => ({
                    ...c,
                    study_block_enabled: v,
                    blocking_enabled: v ? true : c.blocking_enabled,
                  }));
                }}
              />
            </View>
            {studyActiveNow ? (
              <Text style={[t.cardBody, { marginTop: 10 }]}>{s.abStudyActive}</Text>
            ) : null}
          </Card>

          <SectionTitle
            title={`${s.abPickTitle} (${config.blocked_packages.length})`}
          />
          <Card>
            <Text style={t.cardBody}>{s.abPickSub}</Text>
            <View style={styles.pickActions}>
              <PillButton
                label={s.abSelectAll}
                small
                variant="ghost"
                onPress={selectAllApps}
                disabled={apps.length === 0}
              />
              <PillButton
                label={s.abDeselectAll}
                small
                variant="ghost"
                onPress={deselectAllApps}
                disabled={config.blocked_packages.length === 0}
              />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={s.abSearchApps}
              placeholderTextColor={c.muted}
              style={styles.search}
            />
            {filteredApps.length === 0 ? (
              <EmptyState title={s.abPickEmpty} />
            ) : (
              filteredApps.map((a) => {
                const blocked = blockedSet.has(a.packageName);
                return (
                  <Pressable
                    key={a.packageName}
                    onPress={() => toggleBlocked(a.packageName)}
                    style={styles.appRow}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: blocked }}
                  >
                    <View style={styles.appText}>
                      <Text style={styles.appLabel}>{a.label}</Text>
                      <Text style={styles.appPkg}>{a.packageName}</Text>
                    </View>
                    <View
                      style={[
                        styles.checkbox,
                        blocked ? styles.checkboxOn : styles.checkboxOff,
                      ]}
                    >
                      {blocked ? <Ionicons name="checkmark" size={16} color={c.onPrimary} /> : null}
                    </View>
                  </Pressable>
                );
              })
            )}
          </Card>

          <PillButton
            label={saving ? s.saving : s.abSave}
            onPress={onSave}
            variant="primary"
            block
            busy={saving}
            disabled={saving}
          />
        </>
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 44,
    alignSelf: 'flex-start',
    marginBottom: 8,
    marginLeft: -6,
    paddingRight: 12,
  },
  back: { fontFamily: 'PlusJakartaSans', fontSize: 15, fontWeight: '700', color: c.teal700 },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 22,
    padding: 18,
    marginTop: 16,
    shadowColor: '#071321',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  statusCardOn: { backgroundColor: c.teal950, borderColor: c.teal950 },
  statusIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: c.teal100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: { fontFamily: 'PlusJakartaSans', fontSize: 16, fontWeight: '800', color: c.ink },
  statusTitleOn: { color: c.onPrimary },
  statusSub: { fontFamily: 'PlusJakartaSans', fontSize: 12.5, color: c.muted, lineHeight: 18, marginTop: 3 },
  statusSubOn: { color: c.navInactive },
  warnCard: { backgroundColor: c.peach2, borderColor: c.peach, marginTop: 16 },
  warnText: { fontSize: 15, fontWeight: '700', color: c.peachDeep, lineHeight: 21 },
  warnSub: { fontSize: 14, color: c.muted, lineHeight: 20, marginTop: 6 },
  savedText: { fontSize: 14, fontWeight: '700', color: c.teal, marginTop: 12 },
  lockCard: { backgroundColor: c.teal950, borderColor: c.teal950, marginTop: 16 },
  lockTitle: { fontFamily: 'PlusJakartaSans', color: c.onPrimary, fontSize: 20, fontWeight: '800' },
  lockBody: { color: c.navInactive, fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 16 },
  permRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, minHeight: 56 },
  permIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: c.teal100,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  permStateRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  permText: { flex: 1 },
  permTitle: { fontSize: 15, fontWeight: '800', color: c.ink },
  permSub: { fontSize: 13, color: c.muted, lineHeight: 18, marginTop: 2 },
  permState: { fontFamily: 'PlusJakartaSans', fontSize: 13, fontWeight: '800' },
  permOk: { color: c.teal2 },
  permBad: { color: c.red },
  divider: { height: 1, backgroundColor: c.line, marginVertical: 10 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, minHeight: 48 },
  toggleText: { flex: 1 },
  toggleLabel: { fontSize: 15, fontWeight: '800', color: c.ink },
  toggleSub: { fontSize: 13, color: c.muted, lineHeight: 18, marginTop: 2 },
  miniLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: c.muted, marginTop: 14 },
  pickActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  timeRow: { fontSize: 15, color: c.ink, marginTop: 6, fontWeight: '600' },
  search: {
    backgroundColor: c.ice,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 50,
    fontFamily: 'PlusJakartaSans',
    fontSize: 15,
    color: c.ink,
    marginTop: 12,
    marginBottom: 6,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    minHeight: 54,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  appText: { flex: 1 },
  appLabel: { fontSize: 15, fontWeight: '700', color: c.ink },
  appPkg: { fontSize: 12, color: c.muted, marginTop: 2 },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: c.teal, borderColor: c.teal },
  checkboxOff: { backgroundColor: c.white, borderColor: c.line },
});
