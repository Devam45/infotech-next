"use client";

/**
 * A photo of the problem on its way to the assistant: made small here, read
 * by /api/chat/photo, and handed on as an ordinary message in words, so the
 * answer, the saved chat and a booking all know what it showed.
 */

import { useCallback, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { interpolate } from "@/i18n/format";
import type { FaultFinding } from "@/ports/IFaultPhotoReader";
import { useChatController } from "./ChatProvider";
import { shrinkPhoto } from "./shrink-photo";

export type PhotoTrouble = "not_machine" | "bad_image" | "rate_limited" | "unavailable";
export type ProblemPhoto =
  | { state: "none" }
  | { state: "reading"; small: string | null }
  | { state: "failed"; why: PhotoTrouble };

const NONE: ProblemPhoto = { state: "none" };
const KNOWN: PhotoTrouble[] = ["not_machine", "bad_image", "rate_limited"];

export function useProblemPhoto(onRead: (text: string, small: string) => void) {
  const { t, locale } = useI18n();
  const { machines } = useChatController();
  const [photo, setPhoto] = useState<ProblemPhoto>(NONE);
  const running = useRef<AbortController | null>(null);

  const inWords = ({ seen, model, repair }: FaultFinding) => {
    const machine = machines.find((m) => m.device === repair?.device);
    const job = machine?.jobs[repair?.job ?? -1];
    const words = t.chat.photo;
    return [
      interpolate(words.message, { seen }),
      model && interpolate(words.model, { model }),
      job && interpolate(words.looksLike, { repair: `${machine!.name}: ${job}` }),
      words.ask,
    ]
      .filter(Boolean)
      .join(" ");
  };

  async function read(file: File) {
    running.current?.abort();
    const mine = (running.current = new AbortController());
    const fail = (why: PhotoTrouble) => !mine.signal.aborted && setPhoto({ state: "failed", why });
    setPhoto({ state: "reading", small: null });
    let made;
    try {
      made = await shrinkPhoto(file);
    } catch {
      return fail("bad_image");
    }
    if (mine.signal.aborted) return;
    setPhoto({ state: "reading", small: made.small });
    try {
      const body = new FormData();
      body.append("file", made.file, "photo.jpg");
      body.append("locale", locale);
      const res = await fetch("/api/chat/photo", { method: "POST", body, signal: mine.signal });
      const json = (await res.json()) as FaultFinding & { code?: PhotoTrouble };
      if (!res.ok) return fail(KNOWN.find((code) => code === json.code) ?? "unavailable");
      if (mine.signal.aborted) return;
      setPhoto(NONE);
      onRead(inWords(json), made.small);
    } catch {
      fail("unavailable");
    }
  }

  const cancel = useCallback(() => {
    running.current?.abort();
    setPhoto(NONE);
  }, []);

  return { photo, read, cancel };
}
