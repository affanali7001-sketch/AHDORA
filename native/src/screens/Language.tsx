/**
 * Language screen (batch 1, reference image 03) — the FIRST screen
 * of the app. English + Hinglish only (no Urdu/Hindi-script/Arabic
 * UI); the Quran always carries both translations. Select a language,
 * then Continue — picking returns to Profile when reached from there,
 * otherwise goes to Welcome. Same onLang/goTo contract as before.
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ScreenProps } from '../lib/nav';
import { stringsFor, type AppLanguage } from '../lib/strings';
import { F, S, makeL, type Palette } from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { Card } from '../components/ui';
import { BrandHero, PrimaryButton } from '../components/premium';

export default function LanguageScreen({ lang, user, onLang, goTo }: ScreenProps) {
  const c = usePalette();
  const l = makeL(c);
  const styles = makeStyles(c);
  const s = stringsFor(lang);
  const [selected, setSelected] = useState<AppLanguage>(lang);

  function confirm() {
    onLang(selected);
    goTo(user ? 'profile' : 'welcome');
  }

  const options: { value: AppLanguage; title: string; desc: string; badge?: string }[] = [
    { value: 'en', title: 'English', desc: s.langEnglishDesc },
    {
      value: 'hi',
      title: 'Hinglish',
      desc: s.langHinglishDesc,
      badge: 'Recommended',
    },
  ];

  return (
    <ScrollView contentContainerStyle={l.scrollNoNav} showsVerticalScrollIndicator={false}>
      <BrandHero height={180} />

      <Text style={styles.title}>{s.langTitle}</Text>
      <Text style={styles.sub}>{s.langSub}</Text>

      <View style={styles.options}>
        {options.map((opt) => {
          const on = selected === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setSelected(opt.value)}
              style={({ pressed }) => [
                styles.option,
                on && styles.optionOn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={opt.title}
            >
              <View style={[styles.optionIcon, on && styles.optionIconOn]}>
                <Ionicons name="globe-outline" size={20} color={on ? c.goldDeep : c.green} />
              </View>
              <View style={styles.optionText}>
                <View style={styles.optionTitleRow}>
                  <Text style={styles.optionTitle}>{opt.title}</Text>
                  {opt.badge ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{opt.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.optionDesc}>{opt.desc}</Text>
              </View>
              <View style={[styles.radio, on && styles.radioOn]}>
                {on ? <Ionicons name="checkmark" size={15} color={c.onGold} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <PrimaryButton
        label={lang === 'hi' ? 'Aage badhein →' : 'Continue →'}
        onPress={confirm}
        block
      />

      <Card style={styles.noteCard}>
        <Text style={styles.noteText}>{s.langNote}</Text>
      </Card>
    </ScrollView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  title: {
    fontFamily: F.sans,
    fontSize: 26,
    fontWeight: '800',
    color: c.ink,
    letterSpacing: -0.5,
    lineHeight: 31,
    textAlign: 'center',
  },
  sub: {
    fontFamily: F.sans,
    fontSize: 14,
    color: c.muted,
    lineHeight: 22,
    marginTop: 6,
    textAlign: 'center',
  },
  options: { marginTop: 22, gap: 12, marginBottom: 18 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: S.radius,
    paddingHorizontal: 18,
    paddingVertical: 16,
    minHeight: 76,
  },
  optionOn: { borderColor: c.goldDeep, borderWidth: 1.5, backgroundColor: c.tint },
  pressed: { transform: [{ scale: 0.98 }] },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.tint,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionIconOn: { backgroundColor: c.white },
  optionText: { flex: 1 },
  optionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  optionTitle: { fontFamily: F.sans, fontSize: 17, fontWeight: '800', color: c.ink },
  badge: {
    backgroundColor: c.greenDeep,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { fontFamily: F.sans, fontSize: 10.5, fontWeight: '800', color: c.onPrimary },
  optionDesc: { fontFamily: F.sans, fontSize: 12.5, color: c.muted, marginTop: 2, lineHeight: 17 },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: c.muted,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOn: { backgroundColor: c.gold, borderColor: c.goldDeep },
  noteCard: { backgroundColor: c.tint, borderColor: c.tint, marginBottom: 0, marginTop: 6 },
  noteText: {
    fontFamily: F.sans,
    fontSize: 13.5,
    lineHeight: 22,
    color: c.peachInk,
  },
});
