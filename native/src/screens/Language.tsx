/**
 * Language screen — the FIRST screen of the app (also reached from
 * Profile). Five choices, one highlighted, then Continue.
 * Always drawn on the deep-green AHDORA look, in light or dark theme.
 */
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { ScreenProps } from '../lib/nav';
import { stringsForUi, type UiLanguage } from '../lib/strings';
import { F } from '../lib/theme';
import { PillButton } from '../components/ui';

const OPTIONS: { id: UiLanguage; native: string; english: string; recommended?: boolean }[] = [
  { id: 'en', native: 'English', english: 'English (Global)' },
  { id: 'ur', native: 'اردو', english: 'Urdu' },
  { id: 'hd', native: 'हिन्दी', english: 'Hindi' },
  { id: 'hi', native: 'Hinglish', english: 'Hindi + English', recommended: true },
  { id: 'ar', native: 'العربية', english: 'Arabic' },
];

const GOLD = '#E8C98E';

export default function LanguageScreen({ uiLang, user, onUiLang, goTo }: ScreenProps) {
  const [choice, setChoice] = useState<UiLanguage>(uiLang);
  // Text on this screen follows the highlighted choice at once.
  const s = stringsForUi(choice);

  return (
    <LinearGradient colors={['#0B2A21', '#07140F']} style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.brand}>AHDORA</Text>
        <Text style={styles.tag}>Islamic Lifestyle App</Text>
        <Text style={styles.title}>{s.langTitle}</Text>
        <Text style={styles.sub}>{s.langSub}</Text>

        <View style={styles.list}>
          {OPTIONS.map((o) => (
            <Option key={o.id} option={o} selected={choice === o.id} onPress={() => setChoice(o.id)} />
          ))}
        </View>

        <PillButton
          label={`${s.continueLabel}  →`}
          block
          onPress={() => {
            onUiLang(choice);
            goTo(user ? 'profile' : 'welcome');
          }}
        />
      </ScrollView>
    </LinearGradient>
  );
}

function Option({
  option,
  selected,
  onPress,
}: {
  option: (typeof OPTIONS)[number];
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, selected && styles.optionOn, pressed && styles.pressed]}
    >
      <Ionicons name="globe-outline" size={26} color={GOLD} />
      <View style={styles.optionText}>
        <Text style={styles.native}>{option.native}</Text>
        <Text style={styles.english}>{option.english}</Text>
      </View>
      {option.recommended ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Recommended</Text>
        </View>
      ) : null}
      {selected ? (
        <View style={styles.check}>
          <Ionicons name="checkmark" size={18} color="#0D211A" />
        </View>
      ) : (
        <View style={styles.radio} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 22, paddingTop: 40, paddingBottom: 40 },
  brand: { fontFamily: F.sans, fontSize: 34, fontWeight: '800', color: '#F4EBD9', textAlign: 'center', letterSpacing: 4 },
  tag: { fontFamily: F.sans, fontSize: 13, color: '#A9BDB3', textAlign: 'center', marginTop: 2, marginBottom: 26 },
  title: { fontFamily: F.sans, fontSize: 26, fontWeight: '800', color: GOLD, textAlign: 'center' },
  sub: { fontFamily: F.sans, fontSize: 14, color: '#F4EBD9', textAlign: 'center', marginTop: 8, lineHeight: 21 },
  list: { marginTop: 22, marginBottom: 14, gap: 12 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 66,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#24473D',
    backgroundColor: '#0D211A',
  },
  optionOn: { borderColor: GOLD, borderWidth: 1.5, backgroundColor: '#12302A' },
  pressed: { transform: [{ scale: 0.98 }] },
  optionText: { flex: 1 },
  native: { fontFamily: F.sans, fontSize: 19, fontWeight: '700', color: '#F4EBD9' },
  english: { fontFamily: F.sans, fontSize: 12.5, color: '#A9BDB3', marginTop: 1 },
  badge: { backgroundColor: '#0F766E', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontFamily: F.sans, fontSize: 11, color: '#F4EBD9', fontWeight: '700' },
  check: { width: 28, height: 28, borderRadius: 14, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: '#74887E' },
});
