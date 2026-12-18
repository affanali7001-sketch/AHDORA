/**
 * Welcome screen (premium redesign 2026-12-12) — full-height mosque
 * hero image with a dark gradient overlay: Salam greeting, AHDORA
 * title + tagline, page dots, "Get started" primary button and a
 * secondary "Log in" button (both go to the existing login screen,
 * exactly as before). Below the hero, the AHDORA meaning rows and
 * the signup tutorial video are preserved unchanged.
 */
import { useMemo } from 'react';
import { ImageBackground, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { ScreenProps } from '../lib/nav';
import { MEANING, stringsFor } from '../lib/strings';
import { DARK, useAppTheme, usePalette } from '../lib/appTheme';
import { C, F, L, type Palette, makeL, memoByPalette } from '../lib/theme';
import { PrimaryButton, SecondaryButton } from '../components/premium';
import TutorialVideo from '../components/TutorialVideo';
import { SIGNUP_VIDEO_URL } from '../lib/videos';
import WELCOME_MOSQUE_URI from '../assets-embedded/welcome-mosque';

const WELCOME_HERO = { uri: WELCOME_MOSQUE_URI };

export default function WelcomeScreen({ lang, goTo }: ScreenProps) {
  const C = usePalette();
  const styles = useMemo(() => makeStyles(C), [C]);
  const L = useMemo(() => makeL(C), [C]);
  const s = stringsFor(lang);
  const th = useAppTheme();
  return (
    <ScrollView contentContainerStyle={L.scrollNoNav} showsVerticalScrollIndicator={false}>
      <ImageBackground
        source={WELCOME_HERO}
        resizeMode="cover"
        style={styles.hero}
        imageStyle={styles.heroImage}
      >
        <LinearGradient
          colors={['rgba(7,19,33,0.25)', 'rgba(7,19,33,0.45)', 'rgba(7,19,33,0.92)']}
          locations={[0, 0.45, 1]}
          style={styles.heroOverlay}
        >
          <View style={styles.heroTop}>
            {th.splashGreeting ? (
              <View>
                <Text style={styles.arabic}>{s.salamArabic}</Text>
                <Text style={styles.salam}>{s.salam}</Text>
              </View>
            ) : null}
          </View>

          <View>
            <Text style={styles.eyebrow}>{s.eyebrow}</Text>
            <Text style={styles.brand}>AHDORA</Text>
            <Text style={styles.title}>{s.welTitle}</Text>
            <Text style={styles.sub}>{s.welSub}</Text>

            <View style={styles.dots} accessibilityElementsHidden>
              <View style={[styles.dot, styles.dotActive]} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>

            <PrimaryButton label={s.welBtn} onPress={() => goTo('login')} block />
            <SecondaryButton label={s.logIn} onPress={() => goTo('login')} block />
          </View>
        </LinearGradient>
      </ImageBackground>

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
    fontFamily: F.sans,
    fontSize: 44,
    fontWeight: '800',
    color: '#F4EBD9',
    letterSpacing: 3,
    marginTop: 6,
  },
  title: {
    fontFamily: F.sans,
    fontSize: 21,
    fontWeight: '800',
    color: '#F4EBD9',
    marginTop: 4,
  },
  sub: {
    fontFamily: F.sans,
    fontSize: 14,
    color: '#A9BDB3',
    lineHeight: 21,
    marginTop: 5,
  },
  dots: { flexDirection: 'row', gap: 7, marginTop: 18, marginBottom: 18 },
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
