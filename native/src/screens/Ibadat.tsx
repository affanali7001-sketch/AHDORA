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
import { useEffect, useState, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScreenProps } from '../lib/nav';
import { DARK, useAppTheme, usePalette } from '../lib/appTheme';
import { C, F, L, T, type Palette, makeT, makeL, memoByPalette } from '../lib/theme';
import { PillButton } from '../components/ui';

type Entry = { id: string; text: string; at: number };

export default function IbadatScreen({ goTo, user }: ScreenProps) {
  const C = usePalette();
  const styles = useMemo(() => makeStyles(C), [C]);
  const T = useMemo(() => makeT(C), [C]);
  const L = useMemo(() => makeL(C), [C]);
  const th = useAppTheme();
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

  const darkCard = th.dark && { backgroundColor: DARK.card, borderColor: DARK.border };
  const darkText = th.dark && { color: DARK.text };
  const darkMuted = th.dark && { color: DARK.muted };

  return (
    <ScrollView contentContainerStyle={L.scroll} showsVerticalScrollIndicator={false}>
      <Text style={[T.title, darkText]}>Ibadat Activity</Text>
      <Text style={[T.sub, darkMuted]}>
        Ye tumhari apni recorded ibadat, goals aur reflections hain — private, sirf tumhare liye.
        Yahan koi sawab score nahi hai; Allah ka ajr koi number nahi hota.
      </Text>

      <View style={[styles.card, darkCard]}>
        <Text style={[styles.cardTitle, darkText]}>Aaj ki activity record karo</Text>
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
          placeholderTextColor={C.muted}
          multiline
          style={[styles.input, th.dark && { backgroundColor: DARK.bg, color: DARK.text, borderColor: DARK.border }]}
        />
        <PillButton label="Save karo" onPress={add} disabled={!draft.trim()} />
      </View>

      <Text style={[T.eyebrow, { marginTop: 22 }]}>Tumhari history</Text>
      {!loaded ? (
        <Text style={[T.sub, darkMuted]}>Load ho raha hai…</Text>
      ) : entries.length === 0 ? (
        <Text style={[T.sub, darkMuted]}>Abhi kuch record nahi hai. Pehla goal ya reflection upar likho.</Text>
      ) : (
        entries.map((e) => (
          <View key={e.id} style={[styles.card, darkCard]}>
            <Text style={[styles.entryText, darkText]}>{e.text}</Text>
            <View style={styles.entryFoot}>
              <Text style={[styles.entryDate, darkMuted]}>{new Date(e.at).toLocaleDateString()}</Text>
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

const makeStyles = memoByPalette((C: Palette) => StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 12 },
  cardTitle: { fontFamily: F.sans, fontSize: 15.5, fontWeight: '800', color: C.ink },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.tint },
  chipText: { fontFamily: F.sans, fontSize: 14, fontWeight: '700', color: C.teal700 },
  input: { fontFamily: F.sans, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.ink, minHeight: 64, marginBottom: 12 },
  entryText: { fontFamily: F.sans, fontSize: 15, color: C.ink, lineHeight: 21 },
  entryFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  entryDate: { fontFamily: F.sans, fontSize: 12.5, color: C.muted },
  delete: { fontFamily: F.sans, fontSize: 12.5, fontWeight: '700', color: C.red },
}));
