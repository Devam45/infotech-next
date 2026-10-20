/**
 * Cached translation of owner-written content for the visitor's locale.
 *
 * Cache key = locale + SHA-256 of the texts, so a translation is reused
 * until the content changes, and editing an FAQ naturally produces a new
 * key. English (the authoring language) passes straight through.
 *
 * The translator never throws; on failure it returns the originals. Those
 * must not be cached (the page would stay English for a week), so an
 * untranslated result is raised inside the cached function — which
 * unstable_cache does not store — and served uncached this once.
 */

import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { container } from "@/infrastructure/container";
import type { Locale } from "@/i18n/config";

const ONE_WEEK_S = 60 * 60 * 24 * 7;

class UntranslatedError extends Error {
  constructor(readonly texts: string[]) {
    super("translation unavailable");
  }
}

export async function translateTexts(texts: string[], locale: Locale): Promise<string[]> {
  if (locale === "en" || texts.length === 0) return texts;
  const digest = createHash("sha256").update(JSON.stringify(texts)).digest("hex");
  const cached = unstable_cache(
    async () => {
      const out = await container.translator.translate(texts, locale);
      if (out.every((t, i) => t === texts[i])) throw new UntranslatedError(out);
      return out;
    },
    ["content-translation", locale, digest],
    { revalidate: ONE_WEEK_S, tags: ["content-translation"] },
  );
  try {
    return await cached();
  } catch (err) {
    if (err instanceof UntranslatedError) return err.texts;
    throw err;
  }
}
