/**
 * Wraps a repository so its reads (find*, count*, get*) come from Next's
 * data cache, which is shared by every server instance, while any other
 * call (a write) clears that repository's cache. Public pages then reach
 * the database at most once per `revalidate` window per query, and the
 * owner's edits show on the next request.
 *
 * Data changed outside the app (e.g. in the Supabase dashboard) shows
 * within `revalidate` seconds.
 */

import { revalidateTag, unstable_cache } from "next/cache";
import { logger } from "@/lib/logger";

const READ = /^(find|count|get)/;

export function cachedRepository<T extends object>(repo: T, tag: string, revalidate = 300): T {
  const wrapped = new Map<string, unknown>();
  return new Proxy(repo, {
    get(target, prop, receiver) {
      const value: unknown = Reflect.get(target, prop, receiver);
      if (typeof value !== "function" || typeof prop !== "string") return value;
      if (!wrapped.has(prop)) {
        const call = (...args: unknown[]) =>
          (value as (...a: unknown[]) => unknown).apply(target, args);
        wrapped.set(
          prop,
          READ.test(prop)
            ? unstable_cache(async (...args: unknown[]) => call(...args), [tag, prop], {
                tags: [tag],
                revalidate,
              })
            : async (...args: unknown[]) => {
                const result = await call(...args);
                invalidate(tag);
                return result;
              },
        );
      }
      return wrapped.get(prop);
    },
  });
}

function invalidate(tag: string): void {
  try {
    revalidateTag(tag);
  } catch (err) {
    // Outside a request (a script): there is no data cache to clear.
    logger.warn("cache invalidation skipped", {
      tag,
      err: err instanceof Error ? err.message : String(err),
    });
  }
}
