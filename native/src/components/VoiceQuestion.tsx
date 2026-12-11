/**
 * VoiceQuestion — voice-first onboarding card (brief §6).
 * Native speech recognition / TTS library is NOT installed in this
 * project, so this never fakes listening or understanding: tapping
 * Answer shows the honest unavailable state and opens the typing
 * fallback. The typed answer is shown back for confirm/correct,
 * then the flow advances to the next existing question.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AppLanguage } from '../lib/strings';
import { makeT, type Palette } from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { Card, Input, PillButton } from './ui';

type State = 'idle' | 'unavailable' | 'typing' | 'confirm';

export default function VoiceQuestion({
  lang,
  question,
  onConfirmNext,
}: {
  lang: AppLanguage;
  question: string;
  onConfirmNext: () => void;
}) {
  const c: Palette = usePalette();
  const t = makeT(c);
  const hi = lang === 'hi';
  const [state, setState] = useState<State>('idle');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  return (
    <Card>
      <Text style={t.cardTitle}>{question}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={hi ? 'Sawal dobara suno' : 'Hear the question again'}
        onPress={() => setState('unavailable')}
        style={[styles.speaker, { backgroundColor: c.teal100 }]}
      >
        <Text style={{ fontSize: 20 }}>🔊</Text>
      </Pressable>

      {state === 'idle' ? (
        <View style={{ marginTop: 12 }}>
          <PillButton
            label={hi ? '🎙 Jawab do' : '🎙 Answer'}
            block
            onPress={() => setState('unavailable')}
          />
          <View style={{ marginTop: 8 }}>
            <PillButton
              label={hi ? 'Type karke jawab do' : 'Type your answer'}
              variant="ghost"
              block
              onPress={() => setState('typing')}
            />
          </View>
        </View>
      ) : null}

      {state === 'unavailable' ? (
        <View style={{ marginTop: 12 }}>
          <Text style={t.cardBody}>
            {hi
              ? 'Is device par voice sunna/bolna abhi available nahi hai. Type karke jawab de do, ya neeche wala form bhar do.'
              : 'Voice listening/speaking is not available on this device yet. Type your answer, or use the form below.'}
          </Text>
          <View style={{ marginTop: 10 }}>
            <PillButton
              label={hi ? 'Type karke jawab do' : 'Type your answer'}
              block
              onPress={() => setState('typing')}
            />
          </View>
          <View style={{ marginTop: 8 }}>
            <PillButton
              label={hi ? 'Cancel' : 'Cancel'}
              variant="ghost"
              block
              onPress={() => setState('idle')}
            />
          </View>
        </View>
      ) : null}

      {state === 'typing' ? (
        <View style={{ marginTop: 12 }}>
          <Input
            value={answer}
            onChangeText={(v) => { setAnswer(v); setError(''); }}
            placeholder={hi ? 'Apna jawab yahan likho' : 'Write your answer here'}
            accessibilityLabel={hi ? 'Jawab' : 'Answer'}
          />
          {error ? <Text style={t.error}>{error}</Text> : null}
          <View style={{ marginTop: 10 }}>
            <PillButton
              label={hi ? 'Ho gaya' : 'Done'}
              block
              onPress={() => {
                if (!answer.trim()) {
                  setError(hi ? 'Kuch likha nahi gaya. Jawab likho ya cancel karo.' : 'Nothing was entered. Write an answer or cancel.');
                  return;
                }
                setState('confirm');
              }}
            />
          </View>
          <View style={{ marginTop: 8 }}>
            <PillButton label={hi ? 'Cancel' : 'Cancel'} variant="ghost" block onPress={() => setState('idle')} />
          </View>
        </View>
      ) : null}

      {state === 'confirm' ? (
        <View style={{ marginTop: 12 }}>
          <Text style={t.cardBody}>{hi ? 'Tumhara jawab:' : 'Your answer:'}</Text>
          <Text style={[t.cardTitle, { marginTop: 4 }]}>{answer}</Text>
          <View style={{ marginTop: 10 }}>
            <PillButton
              label={hi ? 'Sahi hai, aage badho' : 'Correct, continue'}
              block
              onPress={() => { setAnswer(''); setState('idle'); onConfirmNext(); }}
            />
          </View>
          <View style={{ marginTop: 8 }}>
            <PillButton
              label={hi ? 'Theek karo' : 'Correct it'}
              variant="ghost"
              block
              onPress={() => setState('typing')}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  speaker: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
});
