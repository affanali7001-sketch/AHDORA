/**
 * Permanent per-page cache for Quran page data.
 *
 * Page data is fetched once from the same source as before and then
 * kept on the device (memory + storage), so turning to a page that
 * was already opened is instant and works offline. Only data that
 * passes a shape check is stored, and the stored copy is exactly what
 * the source returned: nothing is rewritten or corrected here.
 * Neighbouring pages are fetched ahead in the background.
 */
type Storage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

export type PageCache<T> = {
  get: (page: number) => Promise<T>;
  /** Fetch these pages in the background; never throws. */
  prefetch: (pages: number[]) => void;
};

export function createPageCache<T>(opts: {
  namespace: string;
  storage: Storage;
  fetchPage: (page: number) => Promise<T>;
  isValid: (value: unknown) => value is T;
  totalPages: number;
}): PageCache<T> {
  const memory = new Map<number, T>();
  const inflight = new Map<number, Promise<T>>();
  const keyOf = (page: number) => `${opts.namespace}:${page}`;

  async function load(page: number): Promise<T> {
    try {
      const raw = await opts.storage.getItem(keyOf(page));
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (opts.isValid(parsed)) return parsed;
      }
    } catch {
      /* A bad stored copy is ignored and fetched again. */
    }
    const fresh = await opts.fetchPage(page);
    if (opts.isValid(fresh)) {
      try {
        await opts.storage.setItem(keyOf(page), JSON.stringify(fresh));
      } catch {
        /* Storage full or unavailable: the page still shows. */
      }
    }
    return fresh;
  }

  function get(page: number): Promise<T> {
    const hit = memory.get(page);
    if (hit !== undefined) return Promise.resolve(hit);
    const pending = inflight.get(page);
    if (pending) return pending;
    const job = load(page)
      .then((value) => {
        memory.set(page, value);
        return value;
      })
      .finally(() => {
        inflight.delete(page);
      });
    inflight.set(page, job);
    return job;
  }

  return {
    get,
    prefetch(pages) {
      for (const p of pages) {
        if (p < 1 || p > opts.totalPages || memory.has(p) || inflight.has(p)) continue;
        void get(p).catch(() => undefined);
      }
    },
  };
}
