/**
 * Server warnings and errors kept for the owner's Insights page, because the
 * hosting plan's own logs last about an hour. Entries carry a developer
 * message and a scrubbed detail, never customer messages or contact details.
 */

export interface ErrorLogEntry {
  level: "warn" | "error";
  message: string;
  detail: string | null;
  release: string | null;
}

export interface ErrorLogSummary {
  level: "warn" | "error";
  message: string;
  count: number;
  lastSeen: string;
  lastDetail: string | null;
}

export interface IErrorLog {
  record(entry: ErrorLogEntry): Promise<void>;
  /** Grouped by level and message, most frequent first. */
  summarize(sinceIso: string): Promise<ErrorLogSummary[]>;
}
