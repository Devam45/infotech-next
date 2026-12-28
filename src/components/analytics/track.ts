/**
 * Browser-side analytics: a tiny batched sender for /api/events.
 *
 * - Events are queued and sent in one request shortly after the first one,
 *   or immediately when the page is hidden/unloaded (sendBeacon survives
 *   navigation to WhatsApp or a tel: link).
 * - Never throws and never blocks the UI; analytics failures are silent.
 * - No-op during server rendering.
 */

import {
  MAX_EVENTS_PER_BATCH,
  type AnalyticsEventName,
  type AnalyticsSurface,
} from "@/core/domain/analytics-events";
import { getOrCreateSessionId } from "@/lib/session-id";

export interface TrackOptions {
  surface?: AnalyticsSurface;
  properties?: Record<string, string | number | boolean>;
}

interface QueuedEvent {
  name: AnalyticsEventName;
  surface?: AnalyticsSurface;
  properties?: Record<string, string | number | boolean>;
}

const ENDPOINT = "/api/events";
const FLUSH_DELAY_MS = 1500;

let queue: QueuedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

function send(body: unknown): void {
  // A local dev server often talks to the live database.
  if (process.env.NODE_ENV === "development") return;
  try {
    const json = JSON.stringify(body);
    const beacon = typeof navigator !== "undefined" && "sendBeacon" in navigator;
    if (beacon && navigator.sendBeacon(ENDPOINT, new Blob([json], { type: "application/json" }))) {
      return;
    }
    void fetch(ENDPOINT, {
      method: "POST",
      body: json,
      headers: { "Content-Type": "application/json" },
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never break the page.
  }
}

/** Send everything queued now. */
export function flush(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (queue.length === 0) return;
  const sessionId = getOrCreateSessionId();
  while (queue.length > 0) {
    send({ kind: "events", sessionId, events: queue.splice(0, MAX_EVENTS_PER_BATCH) });
  }
}

function listenForPageHide(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

/** Record a product event (batched). */
export function track(name: AnalyticsEventName, options: TrackOptions = {}): void {
  if (typeof window === "undefined") return;
  listenForPageHide();
  queue.push({
    name,
    ...(options.surface && { surface: options.surface }),
    ...(options.properties && { properties: options.properties }),
  });
  if (queue.length >= MAX_EVENTS_PER_BATCH) flush();
  else timer ??= setTimeout(flush, FLUSH_DELAY_MS);
}

/** Record 👍 (1) or 👎 (-1) for an assistant answer (sent immediately). */
export function sendFeedback(messageId: string, value: 1 | -1): void {
  if (typeof window === "undefined") return;
  send({ kind: "feedback", sessionId: getOrCreateSessionId(), messageId, value });
}

/** Test hook: drop queued events and timers. */
export function resetAnalyticsForTests(): void {
  queue = [];
  if (timer) clearTimeout(timer);
  timer = null;
}
