/**
 * More — PDF navigation grouping destination. Every existing screen
 * stays reachable here, grouped Home / Quran / Salah / Focus / More.
 * Nothing is deleted, renamed or hidden.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NAV_GROUPS, type ScreenId, type ScreenProps } from '../lib/nav';
import { DARK, useAppTheme, usePalette } from '../lib/appTheme';
import { C, F, L, T, type Palette, makeT, makeL, memoByPalette } from '../lib/theme';

export const SCREEN_LABELS: Partial<Record<ScreenId, string>> = {
  home: 'Home', dashboard: 'Dashboard', search: 'Search', notifications: 'Notifications',
  quran: 'Quran Book', reader: 'Quran Reader', 'now-playing': 'Tilawat Player', para: '30 Paare',
  duas: 'Duas', lifeAyahs: 'Life Ayahs', hifz: 'Hifz', khatmah: 'Khatmah',
  prayer: 'Salah / Prayer Times', prayerJournal: 'Prayer Journal', salahCalendar: 'Salah Calendar',
  qibla: 'Qibla', 'islamic-calendar': 'Islamic Calendar', fasting: 'Roza', mosque: 'Masjid Finder',
  study: 'Study Planner', focus: 'Focus Timer', sleep: 'Sleep', appBlock: 'App Block',
  tasbeeh: 'Tasbeeh', tasbihDesign: 'Tasbih Design', ibadat: 'Ibadat Activity',
  challenges: 'Challenges', friends: 'Friends', analytics: 'Analytics',
  moodRemedy: 'Mood Remedy', profile: 'Profile / Settings', support: 'Support',
};

export default function MoreScreen({ goTo }: ScreenProps) {
  const C = usePalette();
  const styles = useMemo(() => makeStyles(C), [C]);
  const T = useMemo(() => makeT(C), [C]);
  const L = useMemo(() => makeL(C), [C]);
  const th = useAppTheme();
  return (
    <ScrollView contentContainerStyle={L.scroll} showsVerticalScrollIndicator={false}>
      <Text style={[T.title, th.dark && { color: DARK.text }]}>More</Text>
      <Text style={[T.sub, th.dark && { color: DARK.muted }]}>
        Saare features yahan groups me hain — kuch bhi delete ya hide nahi hua.
      </Text>
      {NAV_GROUPS.map((g) => (
        <View key={g.title} style={{ marginTop: 20 }}>
          <Text style={T.eyebrow}>{g.title}</Text>
          <View style={[styles.card, th.dark && { backgroundColor: DARK.card, borderColor: DARK.border }]}>
            {g.screens.map((id, i) => (
              <Pressable
                key={id}
                onPress={() => goTo(id)}
                accessibilityRole="button"
                style={[styles.row, i > 0 && styles.rowBorder, th.dark && { borderTopColor: DARK.border }]}
              >
                <Text style={[styles.rowLabel, th.dark && { color: DARK.text }]}>{SCREEN_LABELS[id] ?? id}</Text>
                <Text style={[styles.chevron, th.dark && { color: DARK.muted }]}>›</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const makeStyles = memoByPalette((C: Palette) => StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, marginTop: 8, overflow: 'hidden' },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: C.line },
  rowLabel: { fontFamily: F.sans, fontSize: 15, fontWeight: '700', color: C.ink },
  chevron: { fontSize: 20, color: C.muted },
}));
