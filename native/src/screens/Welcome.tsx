/**
 * Welcome screen (premium redesign 2026-12-12) — full-height mosque
 * hero image with a dark gradient overlay: Salam greeting, AHDORA
 * title + tagline, page dots, "Get started" primary button and a
 * secondary "Log in" button (both go to the existing login screen,
 * exactly as before). Below the hero, the AHDORA meaning rows and
 * the signup tutorial video are preserved unchanged.
 */
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArchHero } from '../components/ornate';
import type { ScreenProps } from '../lib/nav';
import { MEANING, stringsFor } from '../lib/strings';
import { DARK, useAppTheme, usePalette } from '../lib/appTheme';
import { C, F, L, type Palette, makeL, memoByPalette } from '../lib/theme';
import { PrimaryButton, SecondaryButton } from '../components/premium';
import TutorialVideo from '../components/TutorialVideo';
import { SIGNUP_VIDEO_URL } from '../lib/videos';

const SLIDES = {
  en: [
    { t: 'Live a More Purposeful Life', d: 'Prayer, Quran, focus and good habits, all in one calm place.' },
    { t: 'Build Better Daily Habits', d: 'Track your Salah, stay consistent and grow a little every day.' },
    { t: 'Strengthen Your Connection with Allah', d: 'Read, listen and understand the Quran at your own pace.' },
    { t: 'Your Islamic Companion', d: 'Quran, Salah, Focus, Study and more, free and without ads.' },
  ],
  hi: [
    { t: 'Maqsad ke saath jiyo', d: 'Namaz, Quran, focus aur achhi aadatein, sab ek sukoon bhari jagah par.' },
    { t: 'Rozana ki achhi aadatein banao', d: 'Apni Salah track karo, regular raho aur roz thoda aage badho.' },
    { t: 'Allah se rishta mazboot karo', d: 'Quran apni raftaar se padho, suno aur samjho.' },
    { t: 'Aapka Islamic saathi', d: 'Quran, Salah, Focus, Study aur bahut kuch, free aur bina ads.' },
  ],
};

export default function WelcomeScreen({ lang, goTo }: ScreenProps) {
  const C = usePalette();
  const styles = useMemo(() => makeStyles(C), [C]);
  const L = useMemo(() => makeL(C), [C]);
  const s = stringsFor(lang);
  const th = useAppTheme();
  const [i, setI] = useState(0);
  const slides = SLIDES[lang === 'hi' ? 'hi' : 'en'];
  const last = i === slides.length - 1;
  return (
    <ScrollView contentContainerStyle={L.scrollNoNav} showsVerticalScrollIndicator={false}>
      <ArchHero height={300} />
      <Text style={styles.brand}>AHDORA</Text>
      <Text style={styles.title}>{slides[i].t}</Text>
      <Text style={styles.sub}>{slides[i].d}</Text>
      <View style={styles.dots}>
        {slides.map((_, k) => (
          <Pressable key={k} onPress={() => setI(k)} hitSlop={8} accessibilityLabel={`Slide ${k + 1}`}>
            <View style={[styles.dot, k === i && styles.dotActive]} />
          </Pressable>
        ))}
      </View>
      <PrimaryButton label={last ? s.welBtn : (lang === 'hi' ? 'Aage' : 'Next')} onPress={() => (last ? goTo('signup') : setI(i + 1))} block />
      {!last ? <SecondaryButton label={lang === 'hi' ? 'Skip' : 'Skip'} onPress={() => setI(slides.length - 1)} block /> : null}
      <SecondaryButton label={s.logIn} onPress={() => goTo('login')} block />

      <View style={styles.meaning}>
        {MEANING.map((m) => (
          <View key={`${m.letter}-${m.word}`} style={styles.meaningRow}>
            <Text style={[styles.meaningLetter, th.dark && styles.accentDark]}>{m.letter}</Text>
            <Text style={[styles.meaningDash, th.dark && styles.mutedDark]}>—</Text>
            <Text style={[styles.meaningWord, th.dark && styles.mutedDark]}>{m.word}</Text>
          </View>
        ))}
      </View>

      <TutorialVideo
        url={SIGNUP_VIDEO_URL}
        title={s.welSignupVideoT}
        note={s.welSignupVideoS}
      />
    </ScrollView>
  );
}

const makeStyles = memoByPalette((C: Palette) => StyleSheet.create({
  hero: {
    borderRadius: 28,
    overflow: 'hidden',
    minHeight: 560,
    marginBottom: 8,
    shadowColor: '#07140F',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  heroImage: { borderRadius: 28 },
  heroOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 10,
  },
  heroTop: { minHeight: 84 },
  arabic: {
    fontFamily: F.arabic,
    fontSize: 27,
    color: '#E8C98E',
    marginBottom: 2,
  },
  salam: {
    fontFamily: F.sans,
    fontSize: 30,
    fontWeight: '800',
    color: '#F4EBD9',
    letterSpacing: -0.5,
  },
  eyebrow: {
    fontFamily: F.sans,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.4,
    color: '#E8C98E',
    textTransform: 'uppercase',
  },
  brand: {
    textAlign: 'center',
    fontFamily: F.sans,
    fontSize: 38,
    fontWeight: '800',
    color: C.ink,
    letterSpacing: 3,
    marginTop: 18,
  },
  title: {
    textAlign: 'center',
    fontFamily: F.sans,
    fontSize: 21,
    fontWeight: '800',
    color: C.ink,
    marginTop: 4,
  },
  sub: {
    textAlign: 'center',
    fontFamily: F.sans,
    fontSize: 14,
    color: C.muted,
    lineHeight: 21,
    marginTop: 5,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, marginTop: 18, marginBottom: 18 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(245,235,221,0.35)' },
  dotActive: { width: 22, backgroundColor: '#E8C98E' },
  meaning: { marginTop: 18 },
  meaningRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    paddingVertical: 5,
  },
  meaningLetter: {
    fontFamily: F.sans,
    fontSize: 19,
    fontWeight: '800',
    color: C.teal500,
    width: 20,
  },
  meaningDash: { fontFamily: F.sans, fontSize: 16.5, color: C.muted },
  meaningWord: { fontFamily: F.sans, fontSize: 16.5, color: C.muted },
  mutedDark: { color: DARK.muted },
  accentDark: { color: DARK.accent },
}));
