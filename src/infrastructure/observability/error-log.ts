/**
 * Keeps server warnings and errors in the database (IErrorLog) so the owner
 * can see them on Insights; the hosting plan's own logs last about an hour.
 *
 * Only a short allow-list of context fields is kept (the error text and a
 * few routing facts), with emails and phone-like numbers masked: never
 * customer messages, names or contact details.
 */

import type { ErrorLogEntry, IErrorLog } from "@/ports/IErrorLog";
import { setLogSink, type LogContext } from "@/lib/logger";

const DETAIL_KEYS = ["err", "error", "reason", "from", "to", "status", "code", "path", "routeType"];
const MAX_MESSAGE = 200;
const MAX_DETAIL = 400;
/** Per server instance: a crash loop must not flood the table. */
const MAX_PER_MINUTE = 30;

export function scrub(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\+?\d[\d\s-]{6,}\d/g, "[number]");
}

function describe(value: unknown): string {
  if (value && typeof value === "object" && "message" in value) {
    return String((value as { message: unknown }).message);
  }
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function toErrorLogEntry(
  level: "warn" | "error",
  message: string,
  context: LogContext,
  release: string | null,
): ErrorLogEntry {
  const detail = DETAIL_KEYS.filter((k) => context[k] !== undefined)
    .map((k) => `${k}: ${describe(context[k])}`)
    .join(" · ");
  return {
    level,
    message: scrub(message).slice(0, MAX_MESSAGE),
    detail: detail ? scrub(detail).slice(0, MAX_DETAIL) : null,
    release,
  };
}

export function registerErrorLog(
  log: IErrorLog,
  release: string | null,
  now: () => number = Date.now,
): void {
  let windowStart = now();
  let sent = 0;
  setLogSink((level, message, context) => {
    if (now() - windowStart >= 60_000) {
      windowStart = now();
      sent = 0;
    }
    if (sent >= MAX_PER_MINUTE) return;
    sent++;
    // shortcut: fire-and-forget; an entry can be lost if the serverless
    // instance freezes first. Use waitUntil if the log must be complete.
    log.record(toErrorLogEntry(level, message, context, release)).catch(() => {});
  });
}

/** Server start (instrumentation.ts): keep this deployment's warnings and errors. */
export async function registerServerErrorLog(release: string | null): Promise<void> {
  const { SupabaseErrorLogRepository } =
    await import("@/adapters/repository/supabase/SupabaseErrorLogRepository");
  registerErrorLog(new SupabaseErrorLogRepository(), release);
}
