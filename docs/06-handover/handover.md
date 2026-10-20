# Hand-over guide — InfoTech-Next

> INF-093. Two audiences: **Part A** is for the shop owner (no technical knowledge needed). **Part B** is for whoever maintains the code.

---

## Part A — Running the shop's website

### A1. Signing in

1. Open **https://infotechsys.in/login** on your phone or computer. Tip: on your phone, open it in Chrome, tap ⋮ → **Add to Home screen** so it opens like an app.
2. Pick your language (EN / हि / म) at the top right — the whole admin switches language.
3. Sign in with the owner email and password. After 5 wrong attempts sign-in pauses for 15 minutes (this protects the account).

Only the email(s) configured as owner can get in. Anyone else who creates an account is refused.

### A2. Daily routine (2 minutes)

| Where               | What to do                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Dashboard**       | See open requests, AI chats this week, pending reviews. Anything amber needs attention.                         |
| **Inbox → Leads**   | People who want to buy. Tap **Call** or **WhatsApp**, then set the status (Contacted → Qualified → Won / Lost). |
| **Inbox → Repairs** | Repair / CCTV installation requests. Set In progress → Completed.                                               |
| **Chat transcript** | On any lead or repair, tap **Chat transcript** to read exactly what the customer asked the AI assistant.        |
| **Notes**           | Private notes on each lead/repair — customers never see them.                                                   |

You also get an **email** within seconds whenever the assistant captures a lead or repair, with Call / WhatsApp buttons and the whole conversation.

### A3. Products

- **Add product**: Products → _Add product_. Fill name, brand, category, price **range** (customers never see an exact price), quantity and specifications (RAM, storage…). Save — you land on the product page, where you add photos (they are shrunk automatically on your phone before upload).
- **Out of stock**: tick products in the list → _Mark out of stock_. Or set the quantity to 0.
- **Hide a product**: turn off _Visible on website_.
- **Featured**: turn on _Featured_ to show it on the home page.

The AI assistant and the website's smart search use the name, brand, description and specs — the more detail, the better the recommendations.

### A4. Shop details and hours

**Settings** holds everything the website and the assistant say about the shop: name, phone/WhatsApp, landline, email, address, map pin, brands, social links and **opening hours**. Change anything there and the whole site, Google data and the assistant update within a few minutes — no developer needed.

Holiday or special closing? Edit that day's hours in Settings (and change it back afterwards).

### A5. FAQ, reviews and gallery

- **FAQ**: add the questions customers ask most. Published answers appear on the website **and are treated by the AI assistant as shop policy** (e.g. payment methods, turnaround). Hindi/Marathi visitors see an automatic translation.
- **Reviews**: approve genuine reviews, mark the best as _Featured_ for the home page. Use _Add review_ for reviews from Google/WhatsApp. Delete test reviews.
- **Gallery**: upload before/after photo pairs of repairs.

### A6. The AI assistant

- Answers 24×7 in English, Hindi and Marathi (typed or spoken).
- Searches your real stock, explains specs, suggests things to try at home, and books leads/repairs for you.
- Never quotes exact prices, never promises warranty or turnaround — it hands those to you.
- **Chats** in the admin lists every conversation.

If the assistant ever seems wrong about a policy, add or fix the relevant **FAQ** entry — it follows the FAQ.

### A7. If something looks broken

1. Open **https://infotechsys.in/api/health** — every line should say `"ok"`.
2. If the chat says it has technical trouble, customers are automatically pointed to your WhatsApp; nothing is lost.
3. Contact the developer with the time it happened and a screenshot.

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
