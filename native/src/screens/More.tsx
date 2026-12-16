/**
 * More — PDF navigation grouping destination. Every existing screen
 * stays reachable here, grouped Home / Quran / Salah / Focus / More.
 * Nothing is deleted, renamed or hidden.
 */
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NAV_GROUPS, type ScreenId, type ScreenProps } from '../lib/nav';
import { usePalette } from '../lib/appTheme';
import { F, makeL, makeT, type Palette } from '../lib/theme';

const LABELS: Partial<Record<ScreenId, string>> = {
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

const ICONS: Partial<Record<ScreenId, keyof typeof Ionicons.glyphMap>> = {
  home: 'home-outline', dashboard: 'grid-outline', search: 'search-outline',
  notifications: 'notifications-outline', quran: 'book-outline', reader: 'reader-outline',
  'now-playing': 'headset-outline', para: 'layers-outline', duas: 'hand-left-outline',
  lifeAyahs: 'leaf-outline', hifz: 'bookmark-outline', khatmah: 'flag-outline',
  prayer: 'time-outline', prayerJournal: 'journal-outline', salahCalendar: 'calendar-outline',
  qibla: 'compass-outline', 'islamic-calendar': 'moon-outline', fasting: 'sunny-outline',
  mosque: 'location-outline', study: 'school-outline', focus: 'timer-outline',
  sleep: 'bed-outline', appBlock: 'shield-outline', tasbeeh: 'ellipse-outline',
  tasbihDesign: 'color-palette-outline', ibadat: 'heart-outline', challenges: 'trophy-outline',
  friends: 'people-outline', analytics: 'bar-chart-outline', moodRemedy: 'happy-outline',
  profile: 'person-circle-outline', support: 'help-circle-outline',
};

export default function MoreScreen({ goTo }: ScreenProps) {
  const c = usePalette();
  const t = makeT(c);
  const l = makeL(c);
  const styles = makeStyles(c);
  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      <Text style={t.title}>More</Text>
      <Text style={t.sub}>
        Saare features yahan groups me hain — kuch bhi delete ya hide nahi hua.
      </Text>
      {NAV_GROUPS.map((g) => (
        <View key={g.title} style={{ marginTop: 22 }}>
          <Text style={t.eyebrow}>{g.title}</Text>
          <View style={styles.card}>
            {g.screens.map((id, i) => (
              <Pressable
                key={id}
                onPress={() => goTo(id)}
                accessibilityRole="button"
                accessibilityLabel={LABELS[id] ?? id}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.rowBorder,
                  pressed && styles.rowPressed,
                ]}
              >
                <View style={styles.iconChip}>
                  <Ionicons name={ICONS[id] ?? 'apps-outline'} size={19} color={c.teal700} />
                </View>
                <Text style={styles.rowLabel}>{LABELS[id] ?? id}</Text>
                <Ionicons name="chevron-forward" size={18} color={c.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.white,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.line,
      marginTop: 10,
      overflow: 'hidden',
      shadowColor: '#071321',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    row: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    rowBorder: { borderTopWidth: 1, borderTopColor: c.line },
    rowPressed: { backgroundColor: c.teal100 },
    iconChip: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: c.teal100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowLabel: { flex: 1, fontFamily: F.sans, fontSize: 15, fontWeight: '700', color: c.ink },
  });
