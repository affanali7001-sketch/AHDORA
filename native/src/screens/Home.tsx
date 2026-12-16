/**
 * Home — reference p.10 layout: brand bar, emerald header with
 * Arabic salam, the real user's name, real date + live Hijri date,
 * next-Salah card with countdown and today's five Salah dots
 * (real log only); feature tiles; "Aaj ek nazar me" summary; the
 * Verse of the Day hero last. All data is live; where there is no
 * data yet, an honest empty state is shown — never a fake number.
 */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScreenId, ScreenProps } from '../lib/nav';
import { stringsFor, type AppLanguage } from '../lib/strings';
import { loadMinimal, saveMinimal } from '../lib/minimal';
import { useAppTheme, usePalette } from '../lib/appTheme';
import { Ionicons } from '@expo/vector-icons';
import { F, makeT, makeL, type Palette } from '../lib/theme';
import { Card, Chip, EmptyState, PillButton, TealHead, Tile, TileGrid } from '../components/ui';
import { HeroImageCard } from '../components/premium';
import REFLECTION_HERO_URI from '../assets-embedded/reflection-hero';
import {
  fetchPrayerTimes,
  fetchSalahDay,
  fetchTomorrowFajr,
  formatTime12h,
  minutesUntilTomorrow,
  PRAYER_NAMES,
  todayKey,
  type PrayerRecord,
  type PrayerTimesResponse,
} from '../lib/apiCore';
import { CURATED_AYAHS } from './LifeAyahs';
import {
  myChallenges,
  studyStats,
  type ChallengeParticipation,
  type StudyStats,
} from '../lib/apiSocial';

/** Minutes from now until an HH:mm time today (null when unparsable). */
function minutesUntil(timeHHmm: string, now = new Date()): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeHHmm.trim());
  if (!match) return null;
  const target = new Date(now);
  target.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 60000);
}

/** Preview tag format: "1h 12m" / "45m". */
function shortCountdown(mins: number): string {
  if (mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

type HomeTile = {
  id: ScreenId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  peach?: boolean;
};

/** Local strings for the Minimal today view (Tasbeeh pattern — strings.ts untouched). */
const STRINGS: Record<
  AppLanguage,
  {
    todayTimes: string;
    tapToSee: string;
    tapToHide: string;
    prayed: string;
    minimalNote: string;
    showAllTiles: string;
  }
> = {
  en: {
    todayTimes: "Today's prayer times",
    tapToSee: 'Tap to see all times',
    tapToHide: 'Tap to hide',
    prayed: 'Prayed',
    minimalNote: 'Tiles are hidden in Minimal view — tap below to show them.',
    showAllTiles: 'Show all tiles',
  },
  hi: {
    todayTimes: 'Aaj ke namaz ke time',
    tapToSee: 'Saare time dekhne ke liye dabao',
    tapToHide: 'Chhupane ke liye dabao',
    prayed: 'Padh li',
    minimalNote: 'Minimal view mein tiles chhupe hain — dikhane ke liye neeche dabao.',
    showAllTiles: 'Saare buttons dikhao',
  },
};

export default function HomeScreen({ lang, user, goTo }: ScreenProps) {
  const s = stringsFor(lang);
  const ms = STRINGS[lang];
  const th = useAppTheme();
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const uid = user?.id ?? 'anon';
  const [times, setTimes] = useState<PrayerTimesResponse | null>(null);
  // Tomorrow's Fajr, only when every prayer today is done — the
  // server returns nextPrayer null after Isha, and showing "No
  // prayer times yet" then is wrong (the times did load). Set from
  // the tomorrow fetch in load(); null means not applicable.
  const [tomorrowFajr, setTomorrowFajr] = useState<string | null>(null);
  const [day, setDay] = useState<PrayerRecord | null>(null);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [challenge, setChallenge] = useState<ChallengeParticipation | null>(null);
  const [challengeLoaded, setChallengeLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  /** Minimal today view (Profile toggle) — re-read on every load so
      toggling in Profile takes effect when the user comes back here. */
  const [minimal, setMinimal] = useState(false);
  /** The day's times in Minimal mode start collapsed; tap to expand. */
  const [timesOpen, setTimesOpen] = useState(false);
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick((v) => v + 1), 30000); return () => clearInterval(id); }, []);

  /** Leave the Minimal view from inside it: turn the preference OFF
      (persisted, so it stays off on the next visit) and show the
      full tile view immediately. Without this, a user who switched
      Minimal on in Profile → Settings has no way back from Home —
      the tiles look "vanished" with no exit in sight. */
  const exitMinimal = useCallback(() => {
    setMinimal(false);
    void saveMinimal(uid, false);
  }, [uid]);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.allSettled([
      fetchPrayerTimes(),
      fetchSalahDay(todayKey()),
      studyStats(),
      myChallenges(),
      loadMinimal(uid),
    ]).then(([timesResult, dayResult, statsResult, challengesResult, minimalResult]) => {
      if (!active) return;
      if (timesResult.status === 'fulfilled') {
        setTimes(timesResult.value);
        // All of today's prayers done (after Isha) → the next real
        // prayer is tomorrow's Fajr, not "no times". Fetch it so
        // the card keeps showing a time + countdown.
        if (timesResult.value.nextPrayer === null) {
          void fetchTomorrowFajr().then((fajr) => {
            if (active) setTomorrowFajr(fajr);
          });
        } else {
          setTomorrowFajr(null);
        }
      }
      if (dayResult.status === 'fulfilled') setDay(dayResult.value);
      if (statsResult.status === 'fulfilled') setStats(statsResult.value);
      if (challengesResult.status === 'fulfilled') {
        setChallenge(challengesResult.value.active[0] ?? null);
      }
      if (minimalResult.status === 'fulfilled') setMinimal(minimalResult.value);
      setChallengeLoaded(true);
      if (
        timesResult.status === 'rejected' &&
        dayResult.status === 'rejected' &&
        statsResult.status === 'rejected' &&
        challengesResult.status === 'rejected'
      ) {
        setError(s.loadFailed);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [s.loadFailed, uid]);

  useEffect(load, [load]);

  const now = new Date();
  const dateLine = now
    .toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    .replace(', ', ' · ');
  const hijriDate = times?.hijri?.date
    ? `${times.hijri.date} ${times.hijri.month ?? ''} ${times.hijri.year ?? ''} AH`.replace(/\s+/g, ' ').trim()
    : times?.hijri?.month
      ? `${times.hijri.month} ${times.hijri.year ?? ''}`.trim()
      : '';
  const locationLine = times?.city ? `${times.city}${times.country ? `, ${times.country}` : ''}` : '';
  const verse = CURATED_AYAHS[new Date().getDate() % CURATED_AYAHS.length];

  const next = times?.nextPrayer ?? (tomorrowFajr ? { name: 'Fajr' as const, time: tomorrowFajr } : null);
  const isTomorrow = times?.nextPrayer == null && tomorrowFajr !== null;
  const countdown = next
    ? isTomorrow
      ? minutesUntilTomorrow(next.time)
      : minutesUntil(next.time)
    : null;

  const prayedCount = day
    ? PRAYER_NAMES.filter((name) => day[name].status === 'prayed').length
    : null;

  const tiles: HomeTile[] = [
    { id: 'dashboard', label: s.navDashboard, icon: 'grid-outline' },
    { id: 'prayer', label: s.tilePrayer, icon: 'moon-outline' },
    { id: 'quran', label: s.quranBookTitle, icon: 'book-outline', peach: true },
    { id: 'para', label: s.paraBookTitle, icon: 'library-outline' },
    { id: 'lifeAyahs', label: s.tileLifeAyahs, icon: 'sparkles-outline' },
    { id: 'duas', label: s.tileDuas, icon: 'hand-left-outline' },
    { id: 'tasbeeh', label: s.tileTasbeeh, icon: 'ellipse-outline', peach: true },
    { id: 'hifz', label: s.tileHifz, icon: 'bulb-outline' },
    { id: 'khatmah', label: s.tileKhatmah, icon: 'checkmark-done-outline', peach: true },
    { id: 'qibla', label: s.tileQibla, icon: 'compass-outline' },
    { id: 'fasting', label: s.tileFasting, icon: 'moon-outline', peach: true },
    { id: 'moodRemedy', label: s.tileMood, icon: 'heart-outline', peach: true },
    { id: 'study', label: s.tileStudy, icon: 'school-outline' },
    { id: 'focus', label: s.tileFocus, icon: 'timer-outline' },
    { id: 'sleep', label: s.tileSleep, icon: 'bed-outline' },
    { id: 'challenges', label: s.tileChallenges, icon: 'trophy-outline', peach: true },
    { id: 'salahCalendar', label: s.calTile, icon: 'calendar-outline' },
    { id: 'islamic-calendar', label: s.tileIslamicCal, icon: 'calendar-number-outline', peach: true },
    { id: 'friends', label: s.tileFriends, icon: 'people-outline' },
    { id: 'mosque', label: s.tileMosque, icon: 'location-outline' },
    { id: 'appBlock', label: s.tileAppBlock, icon: 'shield-outline' },
    { id: 'prayerJournal', label: s.journalTitle, icon: 'journal-outline' },
    { id: 'ibadat', label: lang === 'hi' ? 'Ibadat Activity' : 'Ibadat Activity', icon: 'flower-outline', peach: true },
    { id: 'notifications', label: s.tileNotifications, icon: 'notifications-outline' },
    { id: 'search', label: s.searchTitle, icon: 'search-outline' },
    { id: 'profile', label: lang === 'hi' ? 'Profile' : 'Profile', icon: 'person-outline' },
    { id: 'support', label: lang === 'hi' ? 'Support' : 'Support', icon: 'chatbubble-outline' },
    { id: 'more', label: s.navMore, icon: 'apps-outline' },
    { id: 'analytics', label: s.tileAnalytics, icon: 'stats-chart-outline' },
  ];

  const summaryParts: string[] = [];
  if (prayedCount !== null) summaryParts.push(`Namaz ${prayedCount}/5`);
  if (stats) summaryParts.push(`Study ${stats.todayFocusMinutes} min`);
  if (challenge) summaryParts.push(`Challenge Day ${challenge.currentDay}`);
  const summary =
    summaryParts.length > 0
      ? `${summaryParts.join(' · ')} ${s.homeTodayDetail}`
      : s.homeEmpty;

  // The green header is shared by both layouts: salam, greeting,
  // date + Hijri date, and the live next-prayer card with countdown.
  // Extracted once so the Minimal branch below reuses the exact
  // same header instead of duplicating it.
  const tealHead = (
    <TealHead style={styles.tealHeadPad}>
      {th.homeGreeting ? (
        <View>
          <Text style={styles.arabic}>{s.salamArabic}</Text>
          <Text style={styles.greeting}>
            {s.homeGreeting} {user?.name ?? ''}
          </Text>
        </View>
      ) : null}
      <Text style={styles.dateLine}>
        {dateLine}
        {hijriDate ? ` · ${hijriDate}` : ''}{locationLine ? ` · ${locationLine}` : ''}
      </Text>
      {loading ? (
        <ActivityIndicator color={c.onPrimary} style={{ marginTop: 16 }} />
      ) : next && countdown !== null ? (
        <View style={styles.nextCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nextLabel}>
              {s.nextPrayer}
              {isTomorrow ? ` · ${s.tomorrowTag}` : ''}
            </Text>
            <Text style={styles.nextName}>
              {next.name} · {formatTime12h(next.time)}
            </Text>
          </View>
          <Chip label={shortCountdown(countdown)} tone="peach" />
        </View>
      ) : null}
      {day ? (
        <View style={styles.salahDots}>
          {PRAYER_NAMES.map((name) => {
            const prayed = day[name].status === 'prayed';
            return (
              <View key={name} style={styles.salahDotWrap}>
                <View style={[styles.salahDot, prayed && styles.salahDotOn]}>
                  {prayed ? (
                    <Ionicons name="checkmark" size={12} color="#0B5F58" />
                  ) : null}
                </View>
                <Text style={styles.salahDotLabel}>{name}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
      {!loading && !next ? (
        <Text style={[styles.dateLine, { marginTop: 14 }]}>{s.noPrayerToday}</Text>
      ) : null}
    </TealHead>
  );

  // Minimal today view: ONLY the header (next prayer + countdown)
  // and the day's prayer times as an expandable section, plus the
  // exit: a note explaining why the tiles are hidden and a button
  // that turns Minimal off and restores the full tile view. No top
  // bar, no tiles grid, no "Aaj ek nazar me" card, no study or
  // challenge summary — all times come from the fetch above.
  if (minimal) {
    return (
      <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
        {tealHead}
        {times ? (
          <Card>
            <Pressable
              onPress={() => setTimesOpen((v) => !v)}
              style={styles.timesHead}
              accessibilityRole="button"
              accessibilityState={{ expanded: timesOpen }}
            >
              <View style={{ flex: 1 }}>
                <Text style={t.cardTitle}>{ms.todayTimes}</Text>
                <Text style={[t.cardBody, { marginTop: 2 }]}>
                  {timesOpen ? ms.tapToHide : ms.tapToSee}
                </Text>
              </View>
<Ionicons name={timesOpen ? 'chevron-down' : 'chevron-forward'} size={20} color={c.peachInk} />
            </Pressable>
            {timesOpen
              ? PRAYER_NAMES.map((name, i) => (
                  <View
                    key={name}
                    style={[
                      styles.timeRow,
                      i === PRAYER_NAMES.length - 1 && { borderBottomWidth: 0 },
                    ]}
                  >
                    <Text style={styles.timeName}>{name}</Text>
                    {day?.[name]?.status === 'prayed' ? (
                      <Text style={styles.timePrayed}>
                        ✓ {ms.prayed}
                      </Text>
                    ) : null}
                    <Text style={styles.timeValue}>
                      {formatTime12h(times.timings[name])}
                    </Text>
                  </View>
                ))
              : null}
          </Card>
        ) : null}
        {/* Minimal-view exit: explains the hidden tiles and restores
            them in one tap — the view is self-recoverable, so the
            user can never get stuck here. */}
        <Text style={[t.cardBody, { marginTop: 14 }]}>
          {ms.minimalNote}
        </Text>
        <View style={{ marginTop: 10 }}>
          <PillButton
            label={ms.showAllTiles}
            variant="peach"
            block
            onPress={exitMinimal}
          />
        </View>
        {error ? <Text style={t.error}>{error}</Text> : null}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      {/* AHDORA + search bar on a WHITE bar above the green header
          (user request 2026-11-22): the brand sits on white, in deep
          green — NOT inside the green where the salam is. */}
      <View style={styles.topBar}>
        <Text style={styles.brand}>AHDORA</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable
          onPress={() => goTo('notifications')}
          style={styles.searchBtn}
          accessibilityRole="button"
          accessibilityLabel={s.tileNotifications}
        >
          <Ionicons name="notifications-outline" size={20} color={c.peachInk} />
        </Pressable>
        <Pressable
          onPress={() => goTo('search')}
          style={styles.searchBtn}
          accessibilityRole="button"
          accessibilityLabel={s.searchTitle}
        >
          <Ionicons name="search-outline" size={20} color={c.peachInk} />
        </Pressable>
        </View>
      </View>
      {/* Extra top padding (+10px over the default 20) so the salam
          and the rest of the header sit a bit lower (user request). */}
      {tealHead}

      <TileGrid>
        {tiles.map((tile) => (
          <Tile
            key={tile.id}
            label={tile.label}
            peach={tile.peach}
            dark={th.dark}
            onPress={() => goTo(tile.id)}
            icon={
              <Ionicons
                name={tile.icon}
                size={22}
                color={tile.peach ? c.bronze : c.peachInk}
              />
            }
          />
        ))}
      </TileGrid>

      {error && !times && !day && !stats && !challengeLoaded ? (
        <View style={{ marginTop: 14 }}>
          <EmptyState title={s.homeToday} body={error} dark={th.dark} />
        </View>
      ) : (
        <Card>
          <Text style={t.cardTitle}>{s.homeToday}</Text>
          <Text style={[t.cardBody, { marginTop: 6 }]}>{summary}</Text>
          <View style={{ marginTop: 12 }}>
            <PillButton
              label={s.homeDashBtn}
              variant="ghost"
              small
              onPress={() => goTo('dashboard')}
            />
          </View>
        </Card>
      )}

      {/* Verse of the Day — curated ayah on the reflection hero,
          last on Home like reference p.10. */}
      <View style={{ marginTop: 14 }}>
        <HeroImageCard
          image={{ uri: REFLECTION_HERO_URI }}
          eyebrow={lang === 'hi' ? 'Aaj ki Aayat' : 'Verse of the Day'}
          title={`${verse.surah} ${verse.reference}`}
          subtitle={lang === 'hi' ? verse.meaning : verse.english}
          actionLabel={s.tileLifeAyahs}
          onAction={() => goTo('lifeAyahs')}
          height={215}
        >
          <Text style={styles.verseArabic}>{verse.arabic}</Text>
        </HeroImageCard>
      </View>

      {error ? <Text style={t.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 12,
  },
  tealHeadPad: { paddingTop: 30 },
  brand: {
    fontFamily: F.sans,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2.5,
    color: c.peachInk,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.teal100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabic: {
    fontFamily: F.arabic,
    fontSize: 27,
    lineHeight: 40,
    color: c.onPrimary,
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  greeting: {
    fontFamily: F.sans,
    fontSize: 22,
    fontWeight: '800',
    color: c.onPrimary,
    marginTop: 6,
    lineHeight: 27,
  },
  dateLine: {
    fontFamily: F.sans,
    fontSize: 13,
    color: '#D9E8E2',
    marginTop: 4,
    lineHeight: 18,
  },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 20,
    padding: 16,
    marginTop: 14,
  },
  nextLabel: {
    fontFamily: F.sans,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#D9E8E2',
  },
  nextName: {
    fontFamily: F.sans,
    fontSize: 20,
    fontWeight: '800',
    color: c.onPrimary,
    marginTop: 2,
  },
  timesHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chevron: { fontSize: 20, fontWeight: '800', color: c.peachInk },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  timeName: {
    flex: 1,
    fontFamily: F.sans,
    fontSize: 15,
    fontWeight: '700',
    color: c.ink,
  },
  timePrayed: {
    fontFamily: F.sans,
    fontSize: 12.5,
    fontWeight: '700',
    color: c.peachInk,
  },
  timeValue: {
    fontFamily: F.sans,
    fontSize: 15,
    fontWeight: '800',
    color: c.peachInk,
  },
  salahDots: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 4,
  },
  salahDotWrap: { alignItems: 'center', gap: 5, flex: 1 },
  salahDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(245,235,221,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  salahDotOn: { backgroundColor: c.gold, borderColor: c.gold },
  salahDotLabel: { fontFamily: F.sans, fontSize: 11, fontWeight: '700', color: '#D9E8E2' },
  verseArabic: {
    fontFamily: F.arabic,
    color: '#F5EBDD',
    fontSize: 21,
    lineHeight: 36,
    marginTop: 8,
    writingDirection: 'rtl',
    textAlign: 'right',
  },
});
