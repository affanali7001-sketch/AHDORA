/** App wiring for deviceSession.ts (AsyncStorage, native blocker, notifications, audio). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_APP_BLOCK_CONFIG, loadAppBlockConfig, saveAppBlockConfig } from './appBlock';
import { createDeviceSession } from './deviceSession';
import { cancelFastingReminders } from './fasting';
import { takeChallengeUserTarget, takeQuranPageTarget, takeQuranSurahTarget } from './navTarget';
import { cancelPrayerNotifications, cancelSleepWarnings } from './prayerNotifications';
import { stopQuranAudio } from './quranAudio';

export const deviceSession = createDeviceSession({
  storage: AsyncStorage,
  readBlockChoices: async () => {
    const c = await loadAppBlockConfig();
    if (!c) return null;
    return {
      blocking_enabled: c.blocking_enabled,
      prayer_block_enabled: c.prayer_block_enabled,
      sleep_block_enabled: c.sleep_block_enabled,
      study_block_enabled: c.study_block_enabled,
      blocked_packages: c.blocked_packages,
      youtube_allowed: c.youtube_allowed,
      short_video_mode: c.short_video_mode,
      prayer_grace_min: c.prayer_grace_min,
    };
  },
  writeBlockChoices: async (choices) => {
    // Schedules are not restored: they are re-synced from the user's profile.
    await saveAppBlockConfig({ ...DEFAULT_APP_BLOCK_CONFIG, ...choices });
  },
  resetBlocker: async () => {
    await saveAppBlockConfig({ ...DEFAULT_APP_BLOCK_CONFIG });
  },
  stopUserActivity: async () => {
    stopQuranAudio();
    // Taking a target clears it.
    takeChallengeUserTarget();
    takeQuranSurahTarget();
    takeQuranPageTarget();
    await Promise.all([
      cancelPrayerNotifications(),
      cancelSleepWarnings(),
      cancelFastingReminders(),
    ]);
  },
});
