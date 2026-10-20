/**
 * Memoize an async loader for `ttlMs`, coalescing concurrent calls.
 * A failed load is not cached, so the next call retries.
 */
export function ttlCache<T>(
  load: () => Promise<T>,
  ttlMs: number,
  now: () => number = Date.now,
): () => Promise<T> {
  let value: { data: T; expiresAt: number } | null = null;
  let inflight: Promise<T> | null = null;
  return () => {
    if (value && value.expiresAt > now()) return Promise.resolve(value.data);
    inflight ??= load()
      .then((data) => {
        value = { data, expiresAt: now() + ttlMs };
        return data;
      })
      .finally(() => {
        inflight = null;
      });
    return inflight;
  };
}
