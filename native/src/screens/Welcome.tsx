import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import type { ScreenProps } from '../lib/nav';
import { stringsFor } from '../lib/strings';
import { F } from '../lib/theme';
import TutorialVideo from '../components/TutorialVideo';
import { SIGNUP_VIDEO_URL } from '../lib/videos';

function MosqueArtwork() {
  return (
    <View style={styles.artWrap}>
      <Svg width="100%" height="100%" viewBox="0 0 360 330" preserveAspectRatio="xMidYMid slice">
        <Circle cx="305" cy="44" r="19" fill="#EBCB8B" />
        <Circle cx="297" cy="37" r="18" fill="#071321" />
        {Array.from({ length: 34 }, (_, i) => (
          <Circle key={i} cx={(i * 71 + 19) % 350} cy={(i * 43 + 11) % 170} r={i % 5 === 0 ? 1.4 : 0.7} fill="#F4EAD2" opacity={0.8} />
        ))}
        <Path d="M0 232 L48 208 L92 220 L142 192 L190 218 L246 196 L302 218 L360 201 L360 330 L0 330Z" fill="#111E2B" />
        <Path d="M0 257 L72 230 L126 244 L183 219 L236 242 L292 224 L360 248 L360 330 L0 330Z" fill="#0A1722" />
        <Rect x="65" y="205" width="232" height="100" rx="3" fill="#17232C" />
        <Path d="M120 207 C120 151 242 151 242 207Z" fill="#101B26" stroke="#B88A43" strokeWidth="1.5" />
        <Path d="M145 207 C145 178 217 178 217 207Z" fill="#D8A85C" opacity=".12" />
        <Path d="M54 207 L54 110 Q77 85 100 110 L100 207Z" fill="#101B26" stroke="#B88A43" strokeWidth="1.5" />
        <Path d="M264 207 L264 126 Q282 103 300 126 L300 207Z" fill="#101B26" stroke="#B88A43" strokeWidth="1.5" />
        <Path d="M62 113 L62 84 L92 84 L92 113 M270 128 L270 98 L294 98 L294 128" fill="#101B26" stroke="#B88A43" strokeWidth="1.2" />
        <Path d="M76 83 L76 61 L84 48 L92 61 L92 83 M278 97 L278 76 L282 66 L286 76 L286 97" fill="#101B26" stroke="#B88A43" strokeWidth="1.2" />
        <Path d="M160 305 L160 254 Q181 224 202 254 L202 305Z" fill="#071321" stroke="#B88A43" strokeWidth="1.4" />
        <Path d="M91 305 L91 260 Q108 238 125 260 L125 305 M238 305 L238 260 Q255 238 272 260 L272 305" fill="#071321" stroke="#B88A43" strokeWidth="1.2" />
        <Path d="M0 307 Q90 288 180 307 T360 307 L360 330 L0 330Z" fill="#050D16" opacity=".9" />
      </Svg>
    </View>
  );
}

export default function WelcomeScreen({ lang, goTo }: ScreenProps) {
  const s = stringsFor(lang);
  const hindi = lang === 'hi';
  return (
    <LinearGradient colors={['#071321', '#111B2B', '#080F19']} style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <Ionicons name="moon" size={18} color="#E8C98E" />
            <Ionicons name="business-outline" size={40} color="#F4E8D0" />
          </View>
          <Text style={styles.brandName}>AHDORA</Text>
          <Text style={styles.tagline}>Islam  •  Study  •  Focus  •  Better You</Text>
        </View>
        <MosqueArtwork />
        <View style={styles.copy}>
          <Text style={styles.heading}>{hindi ? 'Apni Zindagi Ko\nBehtar Banayein' : 'Build a Better\nVersion of Yourself'}</Text>
          <Text style={styles.subtitle}>{hindi ? 'Deen, Ilm aur Discipline ke saath ek\nproductive aur balanced lifestyle.' : 'A more meaningful, focused and balanced\nlifestyle through faith and discipline.'}</Text>
        </View>
        <View style={styles.dots}>
          <View style={styles.dotActive} /><View style={styles.dot} /><View style={styles.dot} />
        </View>
        <Pressable onPress={() => goTo('login')} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>{hindi ? 'Shuru Karein' : 'Get Started'}</Text>
          <Ionicons name="arrow-forward" size={22} color="#17202B" />
        </Pressable>
        <Pressable onPress={() => goTo('login')} style={styles.login}>
          <Text style={styles.loginText}>{hindi ? 'Already have an account?' : 'Already have an account?'}</Text>
          <Text style={styles.loginAction}>Login</Text>
        </Pressable>
        <View style={styles.tutorial}>
          <TutorialVideo url={SIGNUP_VIDEO_URL} title={s.welSignupVideoT} note={s.welSignupVideoS} />
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#071321' },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 28, justifyContent: 'space-between' },
  brand: { alignItems: 'center', paddingTop: 4 },
  brandMark: { width: 76, height: 68, alignItems: 'center', justifyContent: 'center' },
  brandName: { color: '#F5EBDD', fontFamily: F.sans, fontSize: 34, letterSpacing: 4, fontWeight: '500', marginTop: 2 },
  tagline: { color: '#C6C5C5', fontFamily: F.sans, fontSize: 12, letterSpacing: 1.2, marginTop: 5 },
  artWrap: { height: 300, marginHorizontal: -22, marginTop: 8, overflow: 'hidden' },
  copy: { alignItems: 'center', marginTop: 12 },
  heading: { color: '#F5EBDD', fontFamily: F.sans, fontSize: 30, lineHeight: 38, fontWeight: '700', textAlign: 'center', letterSpacing: -0.6 },
  subtitle: { color: '#D4D7DB', fontFamily: F.sans, fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 14 },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 24, marginBottom: 18 },
  dotActive: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#E9CB96' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#59616E' },
  primary: { minHeight: 58, borderRadius: 32, backgroundColor: '#F1E4D2', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 4 },
  primaryText: { color: '#17202B', fontFamily: F.sans, fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  login: { minHeight: 54, borderRadius: 30, borderWidth: 1, borderColor: '#46505D', backgroundColor: 'rgba(255,255,255,0.04)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 14 },
  loginText: { color: '#E4E6E9', fontFamily: F.sans, fontSize: 13 },
  loginAction: { color: '#E9CB96', fontFamily: F.sans, fontSize: 14, fontWeight: '700' },
  tutorial: { marginTop: 16 },
});
