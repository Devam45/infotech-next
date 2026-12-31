# Hand-over guide — InfoTech-Next

> INF-093. Two audiences: **Part A** points the shop owner to the owner guide. **Part B** is for whoever maintains the code.

---

## Part A — Running the shop's website

The owner's guide (signing in, daily inbox routine, stock, content, the AI assistant and its
on/off switch, weekly Insights, privacy requests, account safety, and a training checklist) is
**[owner-guide.md](./owner-guide.md)**. Backups and restoring: **[backups.md](./backups.md)**.

---

## Part B — Maintainer notes

### B1. Architecture in one paragraph

Next.js 14 App Router monolith on Vercel; Supabase (Postgres + pgvector + Storage + Auth); hexagonal layout (`core` → `ports` ← `adapters`, wired in `src/infrastructure/container.ts`). The AI agent is `core/agent/AgentOrchestrator` using the Vercel AI SDK with four tools (`query_knowledge`, `search_inventory`, `create_lead`, `create_ticket`). See `docs/03-design/` and `docs/04-adr/`.

### B2. Environment variables

| Variable                                                    | Required | Purpose                                                                                                                             |
| ----------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes      | Supabase project (public)                                                                                                           |
| `SUPABASE_SERVICE_ROLE_KEY`                                 | yes      | Server-only DB access (bypasses RLS — never expose)                                                                                 |
| `GEMINI_API_KEY`, `GROQ_API_KEY`                            | yes      | LLM + embeddings                                                                                                                    |
| `RESEND_API_KEY`                                            | yes      | Owner notification email                                                                                                            |
| `OWNER_EMAIL`                                               | yes      | Receives notifications; default admin allowlist                                                                                     |
| `ADMIN_EMAILS`                                              | no       | Comma-separated admin allowlist (defaults to `OWNER_EMAIL`)                                                                         |
| `EMAIL_FROM`                                                | no       | Sender, default `Infotech Assistant <onboarding@resend.dev>` (only delivers to the Resend account owner until a domain is verified) |
| `SITE_URL`                                                  | no       | Canonical URL; defaults to Vercel's production domain                                                                               |
| `AGENT_PRIMARY_MODEL`                                       | no       | Gemini chat model (default `gemini-2.5-flash`)                                                                                      |
| `AGENT_FALLBACK_MODELS`                                     | no       | Comma-separated Groq failover chain (default `openai/gpt-oss-120b,qwen/qwen3.8-27b`)                                                |
| `LANGUAGE_MODEL`                                            | no       | Groq model for language detection & content translation (default `qwen/qwen3.8-27b`)                                                |
| `CHAT_RATE_LIMIT_MAX` / `CHAT_RATE_LIMIT_WINDOW_MS`         | no       | Burst limit per IP (default 20/min)                                                                                                 |
| `CHAT_SESSION_HOURLY_MAX` / `CHAT_IP_HOURLY_MAX`            | no       | Hourly quotas (default 30 per chat session, 200 per IP)                                                                             |
| `CHAT_PHOTO_MODELS`                                         | no       | Models that read a customer's photo of a problem (default `groq:qwen/qwen3.8-27b`, then Gemini; empty hides the photo button)       |
| `CHAT_PHOTO_HOURLY_MAX` / `CHAT_PHOTOS_PER_DAY`             | no       | Photos per visitor and hour (8), and for all visitors a day (40)                                                                    |
| `PUSH_PRIVATE_KEY`                                          | no       | Turns on the owner's phone alerts; how to make it: [setup-llmops.md](setup-llmops.md), step 1c                                      |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_WINDOW_MS`                    | no       | Login throttle (default 5 per 15 min)                                                                                               |
| `EVENTS_RATE_LIMIT_PER_MIN`                                 | no       | Analytics beacons per IP per minute on `/api/events` (default 60)                                                                   |
| LLMOps, copilot, cache, multi-agent settings                | no       | See [setup-llmops.md](setup-llmops.md) (Langfuse, `CRON_SECRET`, model chain, `AGENT_MODE`, cache, timeouts)                        |
| `LLM_PROVIDER`, `EMAIL_PROVIDER`                            | no       | Provider switches (`gemini`/`groq`/`mock`, `resend`/`console`)                                                                      |

**Model deprecations**: when a provider retires a model, change `AGENT_*`/`LANGUAGE_MODEL` in Vercel and redeploy — no code change. List Groq models with `curl -H "Authorization: Bearer $GROQ_API_KEY" https://api.groq.com/openai/v1/models`.

### B3. Deploying

- `main` auto-deploys to Vercel. Work on a branch, open a PR; CI runs lint, typecheck, build and unit tests.
- **Database changes** are SQL files in `infrastructure/db/migrations/`, applied by pasting into the Supabase SQL editor (in order, each once). They are idempotent.
- A daily Vercel Cron (`vercel.json`) pings `/api/health`, which keeps the free Supabase project from pausing.

### B4. Knowledge base

Markdown in `knowledge-base/{en,hi,mr}/`. After editing, run `pnpm ingest:kb` (unchanged files are skipped by content hash). Quality check: `pnpm eval:retrieval`.

### B5. Tests and evals

| Command                 | What                                                                  |
| ----------------------- | --------------------------------------------------------------------- |
| `pnpm test`             | Unit/component tests (CI)                                             |
| `pnpm eval:agent`       | Agent routing + provider-failover evals (no network)                  |
| `pnpm eval:retrieval`   | Retrieval quality against the live KB                                 |
| `pnpm eval:smoke`       | Real end-to-end conversations (spends LLM quota; run before releases) |
| `pnpm test:integration` | Real Supabase/Resend adapters                                         |

### B6. Security model

- All data access is server-side with the service-role key, **after** `infrastructure/auth/owner-guard.ts` checks the session email against the allowlist. Every admin server action and API route calls it.
- RLS allows anonymous reads of public content only; there are no blanket `authenticated` policies (migration 0004).
- Keep Supabase **Auth → Allow new users to sign up** turned OFF.
- Rate limiters are in-memory per serverless instance; for stricter guarantees, add a Redis-backed `IRateLimiter` adapter.

### B7. Troubleshooting

| Symptom                             | Check                                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Site returns 500 everywhere         | `/api/health` → `shopSettings`. Migration 0004 must be applied (the `shop_settings` row).            |
| Chat replies "technical trouble"    | Vercel logs for `model failover` / `agent could not start`. Check API keys and model IDs (B2).       |
| Owner not receiving emails          | Resend dashboard; with `onboarding@resend.dev` mail only reaches the Resend account owner's address. |
| Product not found by chat or search | Product must be active and embedded — re-save it in admin (a warning appears if embedding failed).   |
| Owner locked out                    | Wait 15 minutes (throttle), or confirm their email is in `ADMIN_EMAILS`/`OWNER_EMAIL`.               |
