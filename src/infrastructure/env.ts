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

  // Sender for owner notifications. onboarding@resend.dev works without a
  // verified domain (it can only deliver to the Resend account owner).
  EMAIL_FROM: z.string().min(3).default("Infotech Assistant <onboarding@resend.dev>"),

  // Comma-separated emails allowed into /admin. Defaults to OWNER_EMAIL.
  // A Supabase session alone is NOT enough — the email must be listed here.
  ADMIN_EMAILS: z.string().optional(),

  // Model chain as "provider:model" specs (providers: google, groq,
  // mistral — see infrastructure/model-specs.ts). Each free-tier model has
  // its own quota, so a longer chain of different models adds capacity.
  // Specs for a provider without an API key are skipped.
  //   AGENT_PRIMARY_MODEL    — chat agent (bare id = google)
  //   AGENT_FALLBACK_MODELS  — tried in order when a model fails before
  //                            replying (bare id = groq)
  //   LANGUAGE_MODEL         — small classifications: language, relevance,
  //                            intent, cache checks (bare id = groq)
  //   JUDGE_MODELS           — AI grading of answers (nightly, evals)
  // Groq first: ~1 s answers; on its per-minute limit the chain moves on
  // instantly. Free Gemini can queue for 30 s+, so it is the backup.
  AGENT_PRIMARY_MODEL: z.string().min(1).default("groq:openai/gpt-oss-120b"),
  AGENT_FALLBACK_MODELS: z
    .string()
    .default(
      "google:gemini-3.5-flash-lite,mistral:mistral-small-latest,google:gemini-3.1-flash-lite,groq:qwen/qwen3.8-27b",
    ),
  // A model with no content within this budget is skipped (last one never).
  MODEL_ATTEMPT_TIMEOUT_MS: z.coerce.number().int().min(0).default(8000),
  // 0 = fail over at once on a rate limit (live chat). The AI quality gate
  // sets it so short per-minute limits are waited out on the main model.
  MODEL_RATE_LIMIT_WAIT_MS: z.coerce.number().int().min(0).default(0),
  LANGUAGE_MODEL: z.string().min(1).default("groq:qwen/qwen3.8-27b"),
  // A different model family from the agent: no self-grading, and its own
  // per-minute quota. Checked on every gate run by judge-calibration.eval.ts.
  JUDGE_MODELS: z
    .string()
    .default("groq:qwen/qwen3.8-27b,google:gemini-3.1-flash-lite,groq:openai/gpt-oss-120b"),
  MISTRAL_API_KEY: z.string().min(1).optional(),
  // Workshop assistant search (owner-only). Missing = that source is skipped
  // and the answer says so. Tavily free plan: 1,000 credits a month; YouTube
  // Data API v3: 100 searches a day.
  TAVILY_API_KEY: z.string().min(1).optional(),
  YOUTUBE_API_KEY: z.string().min(1).optional(),
  // Workshop models ("provider:model"; ADR-016 item 4, docs/05-planning/capacity.md).
  // WORKSHOP_MODELS reads the owner's note and drafts the record; its first is also
  // the chat's. WORKSHOP_WRITER_MODELS writes the answer: the fast model got repairs
  // wrong. An empty video model turns that step off.
  WORKSHOP_MODELS: z.string().min(1).default("groq:openai/gpt-oss-120b,google:gemini-3.6-flash"),
  // shortcut: no backup writer, so a refused call shows workshop_unavailable and the
  // owner asks again; decide what happens on a refusal before the screens ship. A
  // backup also needs a longer attempt limit: Gemini's first text can take longer
  // than MODEL_ATTEMPT_TIMEOUT_MS, and only the last model in a chain is exempt.
  WORKSHOP_WRITER_MODELS: z.string().min(1).default("google:gemini-3.6-flash"),
  WORKSHOP_VIDEO_MODEL: z.string().default("google:gemini-3.6-flash"),
  // Daily budgets for the free search services (sliding 24-hour windows):
  // Tavily 1,000 credits a month, YouTube search 100 a day, Gemini YouTube
  // input 8 hours a day (15 moments × 30 minutes = 7.5 h).
  WORKSHOP_WEB_SEARCHES_PER_DAY: z.coerce.number().int().min(0).default(30),
  WORKSHOP_VIDEO_SEARCHES_PER_DAY: z.coerce.number().int().min(0).default(90),
  WORKSHOP_VIDEO_MOMENTS_PER_DAY: z.coerce.number().int().min(0).default(15),
  WORKSHOP_VIDEO_MAX_MINUTES: z.coerce.number().int().positive().default(30),
  // Shop memory: the minimum meaning match (calibrated by
  // src/evals/retrieval/repair-memory.eval.ts) and how much a model-number
  // match adds to the ranking.
  WORKSHOP_MEMORY_MIN_SIMILARITY: z.coerce.number().min(0).max(1).default(0.64),
  WORKSHOP_MODEL_MATCH_WEIGHT: z.coerce.number().min(0).max(2).default(0.5),
  WORKSHOP_ASKS_PER_HOUR: z.coerce.number().int().positive().default(60),
  // AI grading for the workshop quality gate: never the writer's own model (no
  // self-grading), and on its own daily allowance, so the gate can't spend the
  // writer's. No fallback, not onto the writer and not onto the live chat's models:
  // when it's spent or refusing, a case is inconclusive and the run re-runs later.
  WORKSHOP_JUDGE_MODELS: z.string().default("google:gemini-3-flash-preview"),
  // Reads product photos into a draft listing for the owner ("provider:model",
  // must accept images; empty turns it off). No backup model: the owner can
  // always fill the form by hand.
  PRODUCT_PHOTO_MODEL: z.string().default("groq:qwen/qwen3.8-27b"),
  // Reads a customer's photo of a problem in the chat, first model that
  // answers (must accept images; empty hides the photo button).
  CHAT_PHOTO_MODELS: z.string().default("groq:qwen/qwen3.8-27b,google:gemini-3.5-flash-lite"),
  // Prompt-injection guard for customer messages ("provider:model"; empty
  // turns it off). Scores at or above the threshold restrict that turn.
  PROMPT_GUARD_MODEL: z.string().default("groq:meta-llama/llama-prompt-guard-2-86m"),
  PROMPT_GUARD_THRESHOLD: z.coerce.number().min(0).max(1).default(0.9),
  // Screens every finished answer against the shop's safety policy; flagged
  // answers are scored in Langfuse and never cached (empty turns it off).
  SAFEGUARD_MODEL: z.string().default("groq:openai/gpt-oss-safeguard-20b"),

  // Agent architecture: "single" (default), "multi" (router + specialists)
  // or "ab" (each chat session is assigned one of the two — experiment).
  AGENT_MODE: z.enum(["single", "multi", "ab"]).default("single"),
  // Most recent chat messages sent to the model each turn.
  AGENT_HISTORY_WINDOW: z.coerce.number().int().min(2).max(100).default(16),

  // Semantic cache for repeat questions (first message of a chat only).
  SEMANTIC_CACHE_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  SEMANTIC_CACHE_TTL_HOURS: z.coerce.number().positive().default(72),
  SEMANTIC_CACHE_MIN_SIMILARITY: z.coerce.number().min(0.5).max(1).default(0.9),

  // The shop's "Ask for reviews" link from its Google Business Profile. Unset =
  // no review button on finished repairs.
  GOOGLE_REVIEW_URL: z.string().url().optional(),
  // Rings the owner's phone when a customer leaves a request: a P-256 private
  // key, 32 bytes in base64url. Without it the inbox offers no alerts.
  PUSH_PRIVATE_KEY: z.string().optional(),

  // Temporary, while the owner updates prices: the site shows "Price on request",
  // the chat quotes no price at all and its answer cache is paused. Off = normal.
  PRICES_ON_REQUEST: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  // Langfuse (optional). Without keys, tracing is off and nothing changes.
  LANGFUSE_PUBLIC_KEY: z.string().min(1).optional(),
  LANGFUSE_SECRET_KEY: z.string().min(1).optional(),
  LANGFUSE_BASE_URL: z.string().url().default("https://cloud.langfuse.com"),
  // Share of background AI calls (translation, relevance, intent, judge)
  // exported to Langfuse — keeps the free plan's monthly units in budget.
  LANGFUSE_BACKGROUND_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.25),

  // Vercel Cron sends "Authorization: Bearer <CRON_SECRET>".
  CRON_SECRET: z.string().min(16).optional(),
  // Nightly job budgets (free-tier friendly).
  NIGHTLY_INTENT_BATCH: z.coerce.number().int().min(0).max(500).default(40),
  NIGHTLY_JUDGE_SAMPLE: z.coerce.number().int().min(0).max(200).default(15),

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

  // Longer-horizon chat quotas from the acceptance criteria:
  // 30 messages per chat session per hour, 200 per IP per hour.
  CHAT_SESSION_HOURLY_MAX: z.coerce.number().int().positive().default(30),
  CHAT_IP_HOURLY_MAX: z.coerce.number().int().positive().default(200),
  // Photos of a problem: per visitor and hour, and for all visitors a day (the
  // photo model's 100 free calls a day also cover every message's language).
  CHAT_PHOTO_HOURLY_MAX: z.coerce.number().int().positive().default(8),
  CHAT_PHOTOS_PER_DAY: z.coerce.number().int().positive().default(40),

  // Admin login throttle: attempts per email+IP per window.
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  LOGIN_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60_000),
  // Per account across all IPs, per hour: caps a botnet guessing the owner's
  // password (or 2-step code) no matter how many addresses it uses.
  LOGIN_ACCOUNT_HOURLY_MAX: z.coerce.number().int().positive().default(30),

  // Analytics beacons (/api/events): requests per IP per minute.
  EVENTS_RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(60),
  // Public MCP server (/api/mcp): requests per IP per minute.
  MCP_RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(60),

  // Upstash Redis (REST): when both are set, chat and login limits are
  // shared across all serverless instances instead of per instance.
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),

  // Canonical public URL (no trailing slash). Falls back to Vercel's
  // production domain, then localhost for development.
  SITE_URL: z.string().url().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),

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
        ADMIN_EMAILS: process.env.ADMIN_EMAILS,
        EMAIL_FROM: process.env.EMAIL_FROM || undefined,
        AGENT_PRIMARY_MODEL: process.env.AGENT_PRIMARY_MODEL || undefined,
        AGENT_FALLBACK_MODELS: process.env.AGENT_FALLBACK_MODELS || undefined,
        LANGUAGE_MODEL: process.env.LANGUAGE_MODEL || undefined,
        JUDGE_MODELS: process.env.JUDGE_MODELS || undefined,
        MODEL_ATTEMPT_TIMEOUT_MS: process.env.MODEL_ATTEMPT_TIMEOUT_MS || undefined,
        MODEL_RATE_LIMIT_WAIT_MS: process.env.MODEL_RATE_LIMIT_WAIT_MS || undefined,
        MISTRAL_API_KEY: process.env.MISTRAL_API_KEY || undefined,
        TAVILY_API_KEY: process.env.TAVILY_API_KEY || undefined,
        YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY || undefined,
        WORKSHOP_MODELS: process.env.WORKSHOP_MODELS || undefined,
        WORKSHOP_WRITER_MODELS: process.env.WORKSHOP_WRITER_MODELS || undefined,
        // Kept as-is so an empty value turns the step off.
        WORKSHOP_VIDEO_MODEL: process.env.WORKSHOP_VIDEO_MODEL,
        WORKSHOP_WEB_SEARCHES_PER_DAY: process.env.WORKSHOP_WEB_SEARCHES_PER_DAY || undefined,
        WORKSHOP_VIDEO_SEARCHES_PER_DAY: process.env.WORKSHOP_VIDEO_SEARCHES_PER_DAY || undefined,
        WORKSHOP_VIDEO_MOMENTS_PER_DAY: process.env.WORKSHOP_VIDEO_MOMENTS_PER_DAY || undefined,
        WORKSHOP_VIDEO_MAX_MINUTES: process.env.WORKSHOP_VIDEO_MAX_MINUTES || undefined,
        WORKSHOP_MEMORY_MIN_SIMILARITY: process.env.WORKSHOP_MEMORY_MIN_SIMILARITY || undefined,
        WORKSHOP_MODEL_MATCH_WEIGHT: process.env.WORKSHOP_MODEL_MATCH_WEIGHT || undefined,
        WORKSHOP_ASKS_PER_HOUR: process.env.WORKSHOP_ASKS_PER_HOUR || undefined,
        WORKSHOP_JUDGE_MODELS: process.env.WORKSHOP_JUDGE_MODELS || undefined,
        AGENT_MODE: process.env.AGENT_MODE || undefined,
        AGENT_HISTORY_WINDOW: process.env.AGENT_HISTORY_WINDOW || undefined,
        SEMANTIC_CACHE_ENABLED: process.env.SEMANTIC_CACHE_ENABLED || undefined,
        SEMANTIC_CACHE_TTL_HOURS: process.env.SEMANTIC_CACHE_TTL_HOURS || undefined,
        SEMANTIC_CACHE_MIN_SIMILARITY: process.env.SEMANTIC_CACHE_MIN_SIMILARITY || undefined,
        GOOGLE_REVIEW_URL: process.env.GOOGLE_REVIEW_URL || undefined,
        PUSH_PRIVATE_KEY: process.env.PUSH_PRIVATE_KEY || undefined,
        PRICES_ON_REQUEST: process.env.PRICES_ON_REQUEST || undefined,
        LANGFUSE_PUBLIC_KEY: process.env.LANGFUSE_PUBLIC_KEY || undefined,
        LANGFUSE_SECRET_KEY: process.env.LANGFUSE_SECRET_KEY || undefined,
        LANGFUSE_BASE_URL: process.env.LANGFUSE_BASE_URL || undefined,
        LANGFUSE_BACKGROUND_SAMPLE_RATE: process.env.LANGFUSE_BACKGROUND_SAMPLE_RATE || undefined,
        CRON_SECRET: process.env.CRON_SECRET || undefined,
        NIGHTLY_INTENT_BATCH: process.env.NIGHTLY_INTENT_BATCH || undefined,
        NIGHTLY_JUDGE_SAMPLE: process.env.NIGHTLY_JUDGE_SAMPLE || undefined,
        CHAT_SESSION_HOURLY_MAX: process.env.CHAT_SESSION_HOURLY_MAX || undefined,
        CHAT_IP_HOURLY_MAX: process.env.CHAT_IP_HOURLY_MAX || undefined,
        CHAT_PHOTO_HOURLY_MAX: process.env.CHAT_PHOTO_HOURLY_MAX || undefined,
        CHAT_PHOTOS_PER_DAY: process.env.CHAT_PHOTOS_PER_DAY || undefined,
        LOGIN_MAX_ATTEMPTS: process.env.LOGIN_MAX_ATTEMPTS || undefined,
        LOGIN_WINDOW_MS: process.env.LOGIN_WINDOW_MS || undefined,
        LOGIN_ACCOUNT_HOURLY_MAX: process.env.LOGIN_ACCOUNT_HOURLY_MAX || undefined,
        MCP_RATE_LIMIT_PER_MIN: process.env.MCP_RATE_LIMIT_PER_MIN || undefined,
        EVENTS_RATE_LIMIT_PER_MIN: process.env.EVENTS_RATE_LIMIT_PER_MIN || undefined,
        UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL || undefined,
        UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN || undefined,
        // Not `|| undefined`: an empty value switches the model off.
        PRODUCT_PHOTO_MODEL: process.env.PRODUCT_PHOTO_MODEL,
        CHAT_PHOTO_MODELS: process.env.CHAT_PHOTO_MODELS,
        PROMPT_GUARD_MODEL: process.env.PROMPT_GUARD_MODEL,
        PROMPT_GUARD_THRESHOLD: process.env.PROMPT_GUARD_THRESHOLD || undefined,
        SAFEGUARD_MODEL: process.env.SAFEGUARD_MODEL,
        LLM_PROVIDER: process.env.LLM_PROVIDER,
        EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
        CHAT_RATE_LIMIT_MAX: process.env.CHAT_RATE_LIMIT_MAX,
        CHAT_RATE_LIMIT_WINDOW_MS: process.env.CHAT_RATE_LIMIT_WINDOW_MS,
        SITE_URL: process.env.SITE_URL || undefined,
        VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL || undefined,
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

  const siteUrl = (
    server.SITE_URL ??
    (server.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${server.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/$/, "");

  return {
    ...client,
    ...server,
    SITE_URL: siteUrl,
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
