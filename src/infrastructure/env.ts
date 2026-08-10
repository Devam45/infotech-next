/**
 * Centralized, validated environment variables.
 *
 * This module validates all environment variables at import time using Zod.
 * If any required variable is missing or malformed, the app fails fast with
 * a clear error listing exactly what's wrong — instead of crashing later
 * with a cryptic error deep in some adapter.
 *
 * SECURITY — the NEXT_PUBLIC_ rule:
 *   - NEXT_PUBLIC_* variables are bundled into client-side JS (public!).
 *     Only genuinely-public values may use this prefix.
 *   - All other variables are server-only secrets and must NEVER be exposed.
 *   We enforce this by validating server and client vars with separate schemas
 *   and only reading server secrets in server contexts.
 *
 * Usage:
 *   import { env } from "@/infrastructure/env";
 *   const key = env.GEMINI_API_KEY; // typed as string, guaranteed present
 *
 * This is the ONLY module allowed to read process.env directly.
 * Everything else imports the validated `env` object from here.
 */

import { z } from "zod";

/**
 * Schema for SERVER-ONLY variables (secrets).
 * These are never sent to the browser.
 */
const serverSchema = z.object({
  // Supabase server key — bypasses Row Level Security, must stay secret
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is required"),

  // LLM provider API keys
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
  GROQ_API_KEY: z.string().min(1, "GROQ_API_KEY is required"),

  // Email
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required"),
  OWNER_EMAIL: z.string().email("OWNER_EMAIL must be a valid email address"),

  // Which LLM provider to use. Defaults to groq in dev, gemini in prod
  // (the default is applied below based on NODE_ENV).
  LLM_PROVIDER: z.enum(["gemini", "groq", "mock"]).optional(),

  // Which email provider to use. Defaults to console in dev, resend in prod
  // (the default is applied below based on NODE_ENV).
  EMAIL_PROVIDER: z.enum(["resend", "console"]).optional(),

  // Chat rate limiting (INF-077). Both optional with defaults applied
  // at the container factory. Env vars are always strings; z.coerce.number()
  // parses them so consumers see typed numbers.
  //   CHAT_RATE_LIMIT_MAX       — max requests per identifier per window (default 20)
  //   CHAT_RATE_LIMIT_WINDOW_MS — window duration in ms (default 60000 = 1 minute)
  CHAT_RATE_LIMIT_MAX: z.coerce.number().int().positive().optional(),
  CHAT_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().optional(),

  // Node environment — set automatically by Next.js / Vercel
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

/**
 * Schema for CLIENT-SAFE variables (exposed to the browser).
 * These MUST be prefixed with NEXT_PUBLIC_ so Next.js bundles them.
 */
const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
});

/**
 * Parse and validate. We read from process.env explicitly per key
 * because Next.js statically replaces process.env.NEXT_PUBLIC_* at build
 * time — it does NOT support dynamic access like process.env[key] for those.
 */
function buildEnv() {
  const parsedClient = clientSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  // On the client, we only have access to NEXT_PUBLIC_ vars.
  // Skip server validation when running in the browser.
  const isServer = typeof window === "undefined";

  const parsedServer = isServer
    ? serverSchema.safeParse({
        SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        GROQ_API_KEY: process.env.GROQ_API_KEY,
        RESEND_API_KEY: process.env.RESEND_API_KEY,
        OWNER_EMAIL: process.env.OWNER_EMAIL,
        LLM_PROVIDER: process.env.LLM_PROVIDER,
        EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
        CHAT_RATE_LIMIT_MAX: process.env.CHAT_RATE_LIMIT_MAX,
        CHAT_RATE_LIMIT_WINDOW_MS: process.env.CHAT_RATE_LIMIT_WINDOW_MS,
        NODE_ENV: process.env.NODE_ENV,
      })
    : { success: true as const, data: {} as z.infer<typeof serverSchema> };

  const errors: string[] = [];

  if (!parsedClient.success) {
    for (const issue of parsedClient.error.issues) {
      errors.push(`  ${issue.path.join(".")}: ${issue.message}`);
    }
  }

  if (!parsedServer.success) {
    for (const issue of parsedServer.error.issues) {
      errors.push(`  ${issue.path.join(".")}: ${issue.message}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `\n❌ Invalid environment variables:\n${errors.join("\n")}\n\n` +
        `Check your .env.local file (local) or Vercel dashboard (production).\n`,
    );
  }

  const client = parsedClient.success ? parsedClient.data : ({} as z.infer<typeof clientSchema>);
  const server = parsedServer.success ? parsedServer.data : ({} as z.infer<typeof serverSchema>);

  // Apply the LLM_PROVIDER default based on environment:
  // groq in dev (generous free tier), gemini in prod (best quality).
  const llmProvider = server.LLM_PROVIDER ?? (server.NODE_ENV === "production" ? "gemini" : "groq");

  // resend in prod (real delivery), console in dev (no quota, no real mail).
  const emailProvider =
    server.EMAIL_PROVIDER ?? (server.NODE_ENV === "production" ? "resend" : "console");

  return {
    ...client,
    ...server,
    LLM_PROVIDER: llmProvider,
    EMAIL_PROVIDER: emailProvider,
  };
}

/**
 * The validated, typed environment.
 * Import this everywhere instead of reading process.env directly.
 */
export const env = buildEnv();

/** Convenience flags. */
export const isProduction = env.NODE_ENV === "production";
export const isDevelopment = env.NODE_ENV === "development";
export const isTest = env.NODE_ENV === "test";
