/**
 * Structured logging utility.
 *
 * Provides a small, dependency-free logger with severity levels and
 * structured context. Lives in lib/ so every layer (core, adapters,
 * infrastructure, app) can import it without violating layer boundaries.
 *
 * Development: pretty, human-readable colored output.
 * Production: single-line JSON for log aggregators (Vercel, Datadog).
 *
 * Usage:
 *   import { logger } from "@/lib/logger";
 *   logger.info("lead created", { leadId, phone });
 *   logger.error("email failed", { service: "resend", err });
 *
 * Severity is filtered by level: in production the default level is "info",
 * so debug() calls are silenced.
 */

/** Severity levels in ascending order of importance. */
export type LogLevel = "debug" | "info" | "warn" | "error";

/** Numeric priority for each level — used for filtering. */
const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/**
 * Structured context attached to a log line.
 * Values should be JSON-serializable; Error objects are handled specially.
 */
export type LogContext = Record<string, unknown>;

/**
 * The logging contract. Core and adapters depend on this interface,
 * never on a concrete implementation.
 */
export interface ILogger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  /**
   * Create a child logger that automatically includes the given context
   * on every log line. Useful for request-scoped logging.
   *
   * Example: const reqLog = logger.child({ requestId });
   */
  child(context: LogContext): ILogger;
}

/** Keys whose values must never be logged (secret redaction). */
const REDACTED_KEYS = [
  "password",
  "token",
  "apiKey",
  "api_key",
  "secret",
  "authorization",
  "serviceRoleKey",
  "service_role_key",
];

/**
 * Recursively redact secret-looking keys from a context object,
 * so we never accidentally log credentials.
 */
function redact(context: LogContext): LogContext {
  const result: LogContext = {};
  for (const [key, value] of Object.entries(context)) {
    const lowerKey = key.toLowerCase();
    if (REDACTED_KEYS.some((secret) => lowerKey.includes(secret.toLowerCase()))) {
      result[key] = "[REDACTED]";
    } else if (value instanceof Error) {
      // Serialize errors usefully (message + name + stack)
      result[key] = {
        name: value.name,
        message: value.message,
        stack: value.stack,
      };
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = redact(value as LogContext);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/** Receives every warning and error after redaction (see setLogSink). */
export type LogSink = (level: "warn" | "error", message: string, context: LogContext) => void;

// On globalThis: Next bundles instrumentation.ts, which sets the sink, apart
// from the routes, and each bundle has its own copy of this module.
const shared = globalThis as typeof globalThis & { __logSink?: LogSink | null };

/**
 * Also send warnings and errors somewhere that outlives the hosting logs
 * (set once at server start). The sink must not throw or log.
 */
export function setLogSink(next: LogSink | null): void {
  shared.__logSink = next;
}

/**
 * Console-backed structured logger.
 *
 * - In production (NODE_ENV=production): emits one JSON object per line.
 * - Otherwise: emits a readable, prefixed line plus the context object.
 */
export class ConsoleLogger implements ILogger {
  private readonly minLevel: number;
  private readonly baseContext: LogContext;
  private readonly isProd: boolean;

  constructor(options?: { level?: LogLevel; context?: LogContext }) {
    // Read NODE_ENV directly here (lib has no access to infrastructure/env,
    // and this keeps the logger dependency-free).
    this.isProd = process.env.NODE_ENV === "production";
    const defaultLevel: LogLevel = this.isProd ? "info" : "debug";
    this.minLevel = LEVEL_PRIORITY[options?.level ?? defaultLevel];
    this.baseContext = options?.context ?? {};
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    if (LEVEL_PRIORITY[level] < this.minLevel) return; // filtered out

    const merged = redact({ ...this.baseContext, ...(context ?? {}) });
    const timestamp = new Date().toISOString();

    if (this.isProd) {
      // Machine-parseable single-line JSON
      const line = JSON.stringify({ level, msg: message, ts: timestamp, ...merged });
      this.write(level, line);
    } else {
      // Human-readable
      const prefix = `[${timestamp}] ${level.toUpperCase().padEnd(5)}`;
      const hasContext = Object.keys(merged).length > 0;
      if (hasContext) {
        this.write(level, `${prefix} ${message}`, merged);
      } else {
        this.write(level, `${prefix} ${message}`);
      }
    }

    if (shared.__logSink && (level === "warn" || level === "error")) {
      try {
        shared.__logSink(level, message, merged);
      } catch {
        // Logging must never fail the caller.
      }
    }
  }

  private write(level: LogLevel, ...args: unknown[]): void {
    // Route to the matching console method so devtools/Vercel categorize correctly.
    if (level === "error") {
      console.error(...args);
    } else if (level === "warn") {
      console.warn(...args);
    } else {
      console.log(...args);
    }
  }

  debug(message: string, context?: LogContext): void {
    this.log("debug", message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log("info", message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log("warn", message, context);
  }

  error(message: string, context?: LogContext): void {
    this.log("error", message, context);
  }

  child(context: LogContext): ILogger {
    return new ConsoleLogger({
      // Preserve the parent's effective level
      level: (Object.keys(LEVEL_PRIORITY) as LogLevel[]).find(
        (l) => LEVEL_PRIORITY[l] === this.minLevel,
      ),
      context: { ...this.baseContext, ...context },
    });
  }
}

/**
 * The default application logger singleton.
 * Import this for convenience: `import { logger } from "@/lib/logger";`
 */
export const logger: ILogger = new ConsoleLogger();
