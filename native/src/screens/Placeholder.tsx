/**
 * Fallback for an unknown screen id. All 24 real screens are wired
 * in App.tsx, so this should never render; if it does, it says so
 * honestly instead of promising a screen that is "coming soon".
 */
import { ScrollView, Text } from 'react-native';
import type { ScreenProps } from '../lib/nav';
import { stringsFor } from '../lib/strings';
import { L, T, makeT, makeL, type Palette} from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { EmptyState } from '../components/ui';

export default function PlaceholderScreen({ lang }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c);
  const s = stringsFor(lang);
  return (
    <ScrollView contentContainerStyle={l.scrollNoNav} showsVerticalScrollIndicator={false}>
      <Text style={[t.title, { marginBottom: 16 }]}>{s.screenNotFound}</Text>
      <EmptyState title={s.screenNotFound} body={s.screenNotFoundBody} />
    </ScrollView>
  );
}
