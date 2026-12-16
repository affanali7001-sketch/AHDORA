/**
 * Device-level private state across logout / login.
 *
 * Most local data is already stored per user id (Hifz, Tasbeeh, Journal, …)
 * and is not touched here. A few things are device-wide and belong to
 * whoever is signed in: the cached profile, the native app-blocker config,
 * and the on/off switches behind scheduled notifications.
 *
 * On logout those are stashed under the owner's id and cleared from the
 * device. When the same user signs in again the stash is restored; a
 * different user starts clean. An expired session only drops the caches,
 * so it does not silently switch off the owner's prayer/sleep blocking;
 * the rest is released if a different user signs in. Nothing on the server
 * is touched.
 *
 * Dependencies are injected so this can be unit tested without React Native.
 */
export const OWNER_KEY = '@ahdora/device/owner';
export const stashKey = (uid: string): string => `@ahdora/device/stash:${uid}`;

/** Device-wide switches that belong to the signed-in user. */
export const PRIVATE_FLAG_KEYS = [
  '@ahdora/notif/prayerEnabled',
  '@ahdora/notif/fastingEnabled',
  '@ahdora/notif/missedTeaching',
  '@ahdora/sleep/blockApps',
  '@ahdora/sleep/warn5min',
  '@ahdora/adhan/enabled',
  '@ahdora/adhan/voice',
] as const;

/** Re-fetchable copies of server data: dropped, never stashed. */
export const PRIVATE_CACHE_KEYS = ['@ahdora/profile/cache'] as const;

type Storage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type DeviceSessionDeps = {
  storage: Storage;
  /** The blocker choices to keep for this user, or null when unavailable. */
  readBlockChoices: () => Promise<Record<string, unknown> | null>;
  writeBlockChoices: (choices: Record<string, unknown>) => Promise<void>;
  /** Turn the blocker off and drop the app list and schedules. */
  resetBlocker: () => Promise<void>;
  /** Cancel scheduled notifications, stop audio, drop in-memory targets. */
  stopUserActivity: () => Promise<void>;
};

export function createDeviceSession(deps: DeviceSessionDeps) {
  const { storage } = deps;
  // Logout can fire from several 401s at once; run one operation at a time.
  let queue: Promise<void> = Promise.resolve();
  const serial = (job: () => Promise<void>): Promise<void> => {
    const next = queue.then(job, job);
    queue = next.catch(() => undefined);
    return next;
  };
  const quietly = async (job: () => Promise<unknown>): Promise<void> => {
    try {
      await job();
    } catch {
      /* One failing step must not stop the rest of the cleanup. */
    }
  };

  async function release(owner: string): Promise<void> {
    const flags: Record<string, string> = {};
    for (const key of PRIVATE_FLAG_KEYS) {
      await quietly(async () => {
        const value = await storage.getItem(key);
        if (value !== null) flags[key] = value;
      });
    }
    let block: Record<string, unknown> | null = null;
    await quietly(async () => {
      block = await deps.readBlockChoices();
    });
    await quietly(() => storage.setItem(stashKey(owner), JSON.stringify({ flags, block })));
    await quietly(deps.stopUserActivity);
    await quietly(deps.resetBlocker);
    for (const key of [...PRIVATE_FLAG_KEYS, ...PRIVATE_CACHE_KEYS]) {
      await quietly(() => storage.removeItem(key));
    }
    await quietly(() => storage.removeItem(OWNER_KEY));
  }

  return {
    /** Call when the server rejects the session. The owner stays in place. */
    expire: (): Promise<void> =>
      serial(async () => {
        for (const key of PRIVATE_CACHE_KEYS) await quietly(() => storage.removeItem(key));
      }),

    /** Call on an explicit logout or account deletion. */
    end: (): Promise<void> =>
      serial(async () => {
        const owner = await storage.getItem(OWNER_KEY);
        if (owner) await release(owner);
        else {
          for (const key of PRIVATE_CACHE_KEYS) await quietly(() => storage.removeItem(key));
        }
      }),

    /** Call once a user is known to be signed in, before loading their data. */
    begin: (uid: string): Promise<void> =>
      serial(async () => {
        const owner = await storage.getItem(OWNER_KEY);
        if (owner === uid) return;
        if (owner) await release(owner);
        const raw = await storage.getItem(stashKey(uid));
        if (raw) {
          await quietly(async () => {
            const saved = JSON.parse(raw) as {
              flags?: Record<string, unknown>;
              block?: Record<string, unknown> | null;
            };
            for (const key of PRIVATE_FLAG_KEYS) {
              const value = saved.flags?.[key];
              if (typeof value === 'string') await storage.setItem(key, value);
            }
            if (saved.block) await deps.writeBlockChoices(saved.block);
          });
          await quietly(() => storage.removeItem(stashKey(uid)));
        }
        await storage.setItem(OWNER_KEY, uid);
      }),

    /** Call after an account is deleted: nothing of theirs is kept. */
    forget: (uid: string): Promise<void> =>
      serial(() => quietly(() => storage.removeItem(stashKey(uid)))),
  };
}
