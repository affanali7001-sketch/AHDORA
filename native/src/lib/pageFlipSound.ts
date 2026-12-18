/**
 * Page-turn sound for the Quran reader. The sound (assets/sounds/
 * page-flip.wav) is an original, synthesised paper swish.
 *
 * It is never played while a recitation is playing, so it cannot cut
 * the tilawat off. Persisted on/off switch, on by default.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

const KEY = 'ahdora:quran:flipSound';
let enabled = true;
let loaded = false;
let player: AudioPlayer | null = null;

export async function loadFlipSoundPref(): Promise<boolean> {
  if (!loaded) {
    loaded = true;
    try {
      enabled = (await AsyncStorage.getItem(KEY)) !== 'false';
    } catch {
      /* Keep the default. */
    }
  }
  return enabled;
}

export function isFlipSoundOn(): boolean {
  return enabled;
}

export function setFlipSoundOn(on: boolean): void {
  enabled = on;
  void AsyncStorage.setItem(KEY, on ? 'true' : 'false').catch(() => undefined);
}

/** Play the swish; silently does nothing on any problem. */
export function playPageFlip(recitationPlaying: boolean): void {
  if (!enabled || recitationPlaying) return;
  try {
    if (!player) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      player = createAudioPlayer(require('../../assets/sounds/page-flip.wav'));
    }
    void player.seekTo(0);
    player.play();
  } catch {
    /* A missing sound must never break page turning. */
  }
}
