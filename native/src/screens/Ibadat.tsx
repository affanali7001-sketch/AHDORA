/**
 * Ibadat Activity (PDF master spec) — user-recorded worship activity,
 * personal goals and reflections. Private by default, stored per-user
 * on this device (AsyncStorage `ibadat:<uid>`).
 *
 * This is NOT a sawab/Hasanat score: Allah's reward is not a product
 * metric, so nothing here estimates, ranks or calculates divine
 * reward. It is also separate from the Rewards/Points system, which
 * is untouched.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScreenProps } from '../lib/nav';
import { usePalette } from '../lib/appTheme';
import { F, makeT, makeL, type Palette } from '../lib/theme';
import { PillButton } from '../components/ui';

type Entry = { id: string; text: string; at: number };

export default function IbadatScreen({ goTo, user }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const uid = user?.id ?? 'anon';
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(`ibadat:${uid}`)
      .then((raw) => {
        if (!alive) return;
        try {
          const parsed = raw ? (JSON.parse(raw) as Entry[]) : [];
          setEntries(Array.isArray(parsed) ? parsed : []);
        } catch {
          setEntries([]);
        }
        setLoaded(true);
      })
      .catch(() => alive && setLoaded(true));
    return () => { alive = false; };
  }, [uid]);

  async function save(next: Entry[]) {
    setEntries(next);
    try { await AsyncStorage.setItem(`ibadat:${uid}`, JSON.stringify(next)); } catch { /* honest: stays in memory */ }
  }

  function add() {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    void save([{ id: `${Date.now()}`, text, at: Date.now() }, ...entries]);
  }

  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      <Text style={t.title}>Ibadat Activity</Text>
      <Text style={t.sub}>
        Ye tumhari apni recorded ibadat, goals aur reflections hain — private, sirf tumhare liye.
        Yahan koi sawab score nahi hai; Allah ka ajr koi number nahi hota.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Aaj ki activity record karo</Text>
        <View style={styles.links}>
          {([['prayer', 'Namaz'], ['quran', 'Quran'], ['tasbeeh', 'Tasbeeh'], ['fasting', 'Roza']] as const).map(([id, label]) => (
            <Pressable key={id} onPress={() => goTo(id)} accessibilityRole="button" style={styles.chip}>
              <Text style={styles.chipText}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Apna goal ya reflection likho…"
          placeholderTextColor={c.muted}
          multiline
          style={styles.input}
        />
        <PillButton label="Save karo" onPress={add} disabled={!draft.trim()} />
      </View>

      <Text style={[t.eyebrow, { marginTop: 22 }]}>Tumhari history</Text>
      {!loaded ? (
        <Text style={t.sub}>Load ho raha hai…</Text>
      ) : entries.length === 0 ? (
        <Text style={t.sub}>Abhi kuch record nahi hai. Pehla goal ya reflection upar likho.</Text>
      ) : (
        entries.map((e) => (
          <View key={e.id} style={styles.card}>
            <Text style={styles.entryText}>{e.text}</Text>
            <View style={styles.entryFoot}>
              <Text style={styles.entryDate}>{new Date(e.at).toLocaleDateString()}</Text>
              <Pressable onPress={() => void save(entries.filter((x) => x.id !== e.id))} accessibilityRole="button" accessibilityLabel="Delete entry" hitSlop={12} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={styles.delete}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: 20, borderWidth: 1, borderColor: c.line, padding: 16, marginTop: 12 },
  cardTitle: { fontFamily: F.sans, fontSize: 15.5, fontWeight: '800', color: c.ink },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: c.bronze, backgroundColor: c.tint },
  chipText: { fontFamily: F.sans, fontSize: 14, fontWeight: '700', color: c.teal700 },
  input: { fontFamily: F.sans, backgroundColor: c.ice, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: c.ink, minHeight: 64, marginBottom: 12 },
  entryText: { fontFamily: F.sans, fontSize: 15, color: c.ink, lineHeight: 21 },
  entryFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  entryDate: { fontFamily: F.sans, fontSize: 12.5, color: c.muted },
  delete: { fontFamily: F.sans, fontSize: 12.5, fontWeight: '700', color: c.red },
});
