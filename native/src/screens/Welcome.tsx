/**
 * Welcome screen (batch 1, reference images 02/09) — Madinah hero
 * with the AHDORA wordmark, Salam greeting, gold "Get started" CTA
 * (→ signup) and an outlined "Log in" secondary (→ login). Below the
 * hero, the AHDORA meaning rows and the signup tutorial video are
 * preserved unchanged. No carousel dots: there is no carousel, so no
 * fake affordance.
 */
import { ImageBackground, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { ScreenProps } from '../lib/nav';
import { MEANING, stringsFor } from '../lib/strings';
import { DARK, useAppTheme, usePalette } from '../lib/appTheme';
import { F, L, S, type Palette } from '../lib/theme';
import { PrimaryButton, SecondaryButton } from '../components/premium';
import TutorialVideo from '../components/TutorialVideo';
import { SIGNUP_VIDEO_URL } from '../lib/videos';
import WELCOME_MOSQUE_URI from '../assets-embedded/welcome-mosque';

const WELCOME_HERO = { uri: WELCOME_MOSQUE_URI };

export default function WelcomeScreen({ lang, goTo }: ScreenProps) {
  const c = usePalette();
  const styles = makeStyles(c);
  const s = stringsFor(lang);
  const th = useAppTheme();
  return (
    <ScrollView contentContainerStyle={L.scrollNoNav} showsVerticalScrollIndicator={false}>
      <ImageBackground
        source={WELCOME_HERO}
        resizeMode="cover"
        style={styles.hero}
        imageStyle={styles.heroImage}
        accessibilityIgnoresInvertColors
      >
        <LinearGradient
          colors={['rgba(7,19,33,0.42)', 'rgba(7,19,33,0.28)', 'rgba(7,19,33,0.94)']}
          locations={[0, 0.42, 1]}
          style={styles.heroOverlay}
        >
          <View style={styles.heroTop}>
            <Text style={styles.brand}>AHDORA</Text>
            <View style={styles.brandRule} />
            <Text style={styles.eyebrow}>Islamic Lifestyle App</Text>
            {th.splashGreeting ? (
              <View style={styles.salamBlock}>
                <Text style={styles.arabic}>{s.salamArabic}</Text>
                <Text style={styles.salam}>{s.salam}</Text>
              </View>
            ) : null}
          </View>

          <View>
            <Text style={styles.title}>{s.welTitle}</Text>
            <Text style={styles.sub}>{s.welSub}</Text>
            <Text style={styles.pillars}>Quran · Salah · Focus · Habits</Text>

            <View style={styles.ctaBlock}>
              <PrimaryButton label={s.welBtn} onPress={() => goTo('signup')} block />
              <SecondaryButton label={s.logIn} onPress={() => goTo('login')} block onImage />
            </View>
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

const makeStyles = (c: Palette) => StyleSheet.create({
  hero: {
    borderRadius: S.radiusLg,
    borderWidth: 1,
    borderColor: c.goldDeep,
    overflow: 'hidden',
    minHeight: 600,
    marginBottom: 8,
    shadowColor: '#071321',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  heroImage: { borderRadius: S.radiusLg },
  heroOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 12,
  },
  heroTop: { alignItems: 'center', minHeight: 150 },
  brand: {
    fontFamily: F.sans,
    fontSize: 38,
    fontWeight: '800',
    color: '#F5EBDD',
    letterSpacing: 4,
  },
  brandRule: {
    width: 84,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: '#E8C98E',
    marginVertical: 8,
  },
  eyebrow: {
    fontFamily: F.sans,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.4,
    color: '#E8C98E',
    textTransform: 'uppercase',
  },
  salamBlock: { alignItems: 'center', marginTop: 22 },
  arabic: {
    fontFamily: F.arabic,
    fontSize: 26,
    color: '#E8C98E',
    marginBottom: 2,
    textAlign: 'center',
  },
  salam: {
    fontFamily: F.sans,
    fontSize: 24,
    fontWeight: '800',
    color: '#F5EBDD',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  title: {
    fontFamily: F.sans,
    fontSize: 26,
    fontWeight: '800',
    color: '#F5EBDD',
    letterSpacing: -0.4,
    lineHeight: 32,
  },
  sub: {
    fontFamily: F.sans,
    fontSize: 14.5,
    color: '#D8DEDA',
    lineHeight: 22,
    marginTop: 6,
  },
  pillars: {
    fontFamily: F.sans,
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#E8C98E',
    marginTop: 12,
  },
  ctaBlock: { marginTop: 20 },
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
    color: c.green,
    width: 20,
  },
  meaningDash: { fontFamily: F.sans, fontSize: 16.5, color: c.muted },
  meaningWord: { fontFamily: F.sans, fontSize: 16.5, color: c.muted },
  mutedDark: { color: DARK.muted },
  accentDark: { color: DARK.accent },
});
