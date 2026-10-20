/**
 * Personal-data masking for anything that leaves our servers for
 * observability (Langfuse traces).
 *
 * Deliberately deterministic pattern matching, not AI: masking must be
 * predictable, auditable and free, and run on every span. It covers
 * phone numbers (Indian mobile/landline formats), email addresses and
 * fields whose key names a person (customer_name, phone, …) — including
 * inside JSON-encoded strings, which is how AI SDK spans carry prompts.
 *
 * Known limit: a name typed in free text ("my name is …") is not detected.
 * Traces are therefore also kept short (30 days) and access-restricted.
 */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// +91 / 91 / 0 prefix optional, 10-digit mobile starting 6–9, separators allowed.
const MOBILE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9](?:[\s-]?\d){9}(?!\d)/g;
// STD code + number, e.g. 0251-2801545.
const LANDLINE = /(?<!\d)0\d{2,4}[\s-]?\d{6,8}(?!\d)/g;

const SENSITIVE_KEYS = new Set([
  "customer_name",
  "customername",
  "customer_phone",
  "customerphone",
  "phone",
  "phone_number",
  "phonenumber",
  "email",
  "customer_email",
]);

const MAX_DEPTH = 20;

export function maskText(text: string): string {
  return text.replace(EMAIL, "[EMAIL]").replace(MOBILE, "[PHONE]").replace(LANDLINE, "[PHONE]");
}

function maskString(value: string, depth: number): string {
  const trimmed = value.trimStart();
  if ((trimmed.startsWith("{") || trimmed.startsWith("[")) && depth < MAX_DEPTH) {
    try {
      return JSON.stringify(maskValue(JSON.parse(value), depth + 1));
    } catch {
      // Not JSON — fall through to plain text masking.
    }
  }
  return maskText(value);
}

function maskValue(value: unknown, depth: number): unknown {
  if (depth > MAX_DEPTH) return value;
  if (typeof value === "string") return maskString(value, depth);
  if (Array.isArray(value)) return value.map((v) => maskValue(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      out[key] =
        SENSITIVE_KEYS.has(key.toLowerCase()) && v !== null && v !== undefined && v !== ""
          ? "[REDACTED]"
          : maskValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

/** Mask personal data anywhere inside a value (strings, arrays, objects). */
export function maskPII<T>(value: T): T {
  return maskValue(value, 0) as T;
}
