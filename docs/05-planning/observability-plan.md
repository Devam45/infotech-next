# Observability, Metrics & Launch Plan (Phase 9)

> **Status:** Built (all phases A–E, G–I; F optional) — migrations 0005/0006 and account setup pending · **Date:** 24 Sep 2026 · **Owner:** Devam · **Tracker:** INF-096 – INF-130
>
> **Goal:** launch the assistant on free-tier AI and, from the first real conversation, record everything needed to (1) run it reliably, (2) improve answer quality, and (3) publish honest usage numbers after a 4–8 week measurement window.

---

## 1. Success criteria

The phase is done when all of these are true:

1. Every chat turn produces a row in our own database with model, latency, tokens, tools and outcome — **no turn goes unrecorded**, including failures.
2. Every AI call (chat, language detection, translation, search relevance, intent classification) appears as a trace in Langfuse, grouped by conversation, **with phone numbers and names masked before export**.
3. The owner sees an **Insights** page in admin with the KPIs in §4, and can export them to CSV.
4. Customer 👍/👎 on answers is recorded in both our DB and Langfuse.
5. Bad real-world answers can be turned into regression test cases, and a nightly workflow runs quality evals.
6. The site runs on free tiers with enough headroom for expected traffic (§8 Phase D).
7. All of it is covered by unit tests, documented in ADR-011, and disclosed in the privacy policy.

**Non-goals:** self-hosted Prometheus/Grafana; paid plans; A/B testing infrastructure; real-time alerting before launch (optional Phase F).

---

## 2. Architecture

```mermaid
flowchart LR
  subgraph Vercel["Next.js on Vercel (serverless)"]
    UI["Chat UI / site<br/>client events + 👍/👎"] -->|sendBeacon| EV["/api/events"]
    UI --> CHAT["/api/chat"]
    CHAT --> ORCH["AgentOrchestrator<br/>(core)"]
    ORCH -->|AI SDK telemetry| OTEL["OpenTelemetry NodeSDK<br/>instrumentation.ts"]
    CHAT --> REC["TurnMetricsCollector +<br/>AnalyticsService (core)"]
    CRON["/api/cron/nightly"] --> INTENT["Intent classifier<br/>+ judge sample<br/>+ retention"]
  end
  OTEL -->|LangfuseSpanProcessor<br/>+ PII mask| LF[("Langfuse Cloud (EU)<br/>traces · cost · scores<br/>30-day history")]
  REC --> PG[("Supabase Postgres<br/>chat_turns · events<br/>status history<br/>permanent source of truth")]
  EV --> PG
  INTENT --> PG
  PG --> INS["Admin Insights page<br/>+ CSV export"]
```

**Three layers, three jobs:**

| Layer            | Tool                                                                                        | Job                                                                             | Retention                                |
| ---------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------- |
| Instrumentation  | OpenTelemetry (`@opentelemetry/sdk-node`) + AI SDK v7 `telemetry`                           | Vendor-neutral capture of every AI call, tool call, embedding                   | —                                        |
| AI observability | Langfuse Cloud, EU region (`@langfuse/otel`, `@langfuse/vercel-ai-sdk`, `@langfuse/client`) | Debug prompts, inspect traces, cost/latency per model, quality scores, datasets | 30 days (free Hobby)                     |
| Business KPIs    | Our Postgres + admin Insights page                                                          | The numbers we publish: chats, leads, containment, conversion, CSAT             | Permanent (12-month raw-event retention) |

**Why not Prometheus / LangSmith** (recorded in ADR-011): Prometheus _pulls_ metrics from long-running servers, and serverless functions have nothing stable to scrape; the serverless-appropriate equivalent is OTel → OTLP → Grafana Cloud (optional Phase F). LangSmith is centred on LangChain, which we don't use, and its free plan (5k traces, 14 days, 1 seat) is smaller than Langfuse's (50k units, 30 days, 2 users).

**Hexagonal-architecture rules (unchanged):**

- `src/core/` imports only the provider-neutral `ai` package; **no `@langfuse/*` or `@opentelemetry/*` in core.**
- New ports: `IAnalyticsRepository` (turns, events, feedback), `served-model` (contract between the fallback middleware and core metrics); later `IQualitySignalSink` (👍/👎 → Langfuse score) and `IIntentClassifier`. Status history needs no port — it is written by database triggers.
- Langfuse and OTel wiring lives only in `src/infrastructure/observability/` and `instrumentation.ts`.
- **Langfuse is optional:** with no `LANGFUSE_*` keys the app runs unchanged (no-op adapters). Tests and CI never need keys.

---

## 3. Data model — migration `0005_observability.sql`

| Table / change                                       | Columns (key ones)                                                                                                                                                                                                                                                                                                                                                                                                                      | Written by                                   |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `chat_turns` (new)                                   | `id`, `session_id`, `conversation_id` → conversations, `message_id`, `turn_index`, `created_at`, `locale`, `language`, `outcome` (`answered`/`error`/`offline_fallback`/`aborted`), `model_id`, `models_used` text[], `failover_count`, `step_count`, `tools` text[], `first_token_ms`, `total_ms`, `input_tokens`, `output_tokens`, `cached_input_tokens`, `reasoning_tokens`, `prompt_version`, `cache_hit`, `trace_id`, `error_kind` | Chat route via `AnalyticsService.recordTurn` |
| `analytics_events` (new)                             | `id`, `created_at`, `session_id`, `name`, `surface`, `properties` jsonb (≤ 2 KB) — the allowed names/surfaces are a closed list validated in `core/domain/Analytics.ts`                                                                                                                                                                                                                                                                 | `/api/events`                                |
| `turn_feedback` (new)                                | `session_id`, `message_id` (joins to `chat_turns.message_id`), `value` (+1/−1), timestamps; unique per (session, message)                                                                                                                                                                                                                                                                                                               | `/api/events`                                |
| `lead_status_history`, `ticket_status_history` (new) | `lead_id`/`ticket_id`, `from_status`, `to_status`, `changed_at`, `backfilled`                                                                                                                                                                                                                                                                                                                                                           | Database triggers                            |
| `conversations` (alter)                              | `classified_intent` (existing `intent_type` enum), `intent_confidence`, `intent_classified_at` — separate from `detected_intent`, which the agent sets only when it captures a lead/ticket                                                                                                                                                                                                                                              | Nightly classifier                           |
| Views                                                | `v_conversation_outcomes`, `v_daily_turns` (security_invoker, revoked from anon); more added with the Insights page                                                                                                                                                                                                                                                                                                                     | SQL, read by Insights page                   |

RLS: all new tables are service-role only (same pattern as migration 0004). No IP addresses are stored anywhere; `session_id` is the anonymous chat session.

**Event names:** `chat_opened` (`prefilled`), `suggestion_clicked`, `escalation_clicked` (`channel`: whatsapp/call), `product_opened_from_chat` (`product_id`), `inventory_search` (`query`, `result_count`, `used_fallback`), `voice_input_used`, `language_switched` (`from`, `to`). WhatsApp/call links, product links in chat and `data-track` elements are captured by one delegated click listener, so new links are tracked automatically. 👍/👎 go to `turn_feedback`, not events.

---

## 4. KPI definitions (fixed _before_ launch)

Frozen in **[kpi-definitions.md](kpi-definitions.md)** — the only source of truth for every published number (units, turn outcomes, formulas, measurement window and reporting rules). Summary of what it covers: chats handled, answer success rate, containment rate, lead/ticket capture rate (using the nightly `classified_intent`, not the agent-set `detected_intent`, which would be circular), conversion, time to first contact, CSAT with feedback coverage, first-token and total latency (p50/p95), failover rate, model mix, tokens per turn and notional cost, cache hit rate, zero-result search rate and language mix.

---|---|---|
| **Chats handled** | Conversations with ≥ 1 user message | `conversations` |
| **Answer success rate** | Turns with `outcome = answered` ÷ all turns | `chat_turns` |
| **Containment rate** | Conversations with ≥ 1 answered turn, **no** failed turn, and **no** `escalation_clicked` from the chat surface ÷ chats handled | `chat_turns` + `analytics_events` |
| **Lead capture rate** | Conversations with a lead ÷ conversations with `intent = buy` | `leads` + `conversations.intent` |
| **Ticket capture rate** | Conversations with a ticket ÷ conversations with `intent ∈ {repair, cctv}` | `tickets` + intent |
| **Conversion** | Leads reaching `won` ÷ leads closed (`won` + `lost`) | `lead_status_history` |
| **Time to first contact** | Median of (first `new → contacted` change − lead created) | `lead_status_history` |
| **CSAT** | 👍 ÷ (👍 + 👎), reported with feedback coverage (% of turns rated) | `turn_feedback` |
| **Latency** | Median (p50) and slowest-5% (p95) of `first_token_ms` and `total_ms` | `chat_turns` |
| **Failover rate** | Turns where `failover_count > 0` ÷ turns | `chat_turns` |
| **Tokens per chat** + **notional cost** | Tokens × public list price per model (prices kept in a versioned config file with its source date) | `chat_turns` |
| **Cache hit rate** (after Phase D) | Turns with `cache_hit` ÷ turns | `chat_turns` |
| **Zero-result search rate** + top unmet queries | `inventory_search` with `result_count = 0` ÷ all searches; grouped by meaning | `analytics_events` |
| **Language mix** | Share of chats by `language` (en/hi/mr) | `conversations` |

---

## 5. Workstreams and tasks

Effort is in focused working days. IDs continue the tracker.

### Phase 0 — Decisions & prerequisites (0.5 day)

| ID      | Task                                                                                                                                                                                                                | Done when                                              | Effort |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------ |
| INF-096 | **ADR-011: Observability architecture** (OTel + Langfuse + first-party KPIs; Prometheus/LangSmith rejected, with reasons)                                                                                           | ADR merged                                             | 0.25   |
| INF-097 | **You:** create a free Langfuse Cloud account (**EU region**), project `infotech-next`; add `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_BASE_URL=https://cloud.langfuse.com` to `.env.local` and Vercel | Keys present; health check shows Langfuse "configured" | 0.1    |
| INF-098 | Freeze KPI definitions (§4) in `docs/05-planning/kpi-definitions.md`                                                                                                                                                | Doc merged                                             | 0.15   |

### Phase A — First-party metrics (3.5 days)

| ID      | Task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Done when                                                                  | Effort |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------ |
| INF-099 | Migration `0005_observability.sql` (tables, enums, views, RLS) + ports + Supabase adapters                                                                                                                                                                                                                                                                                                                                                                                                                                 | **You** run it in the SQL editor; anon client reads 0 rows from new tables | 0.75   |
| INF-100 | Turn recording: `TurnMetricsCollector` (core) hooks streamText's `onChunk`/`onStepEnd`/`onError`/`onAbort` for first-token time, steps, tokens and tools; the fallback middleware tags each step with the model that served it (`ports/served-model`); `AnalyticsService.recordTurn` writes the row from the UI stream's `onEnd`, which fires for every outcome (verified: success, provider error, mid-stream error, abort). Offline fallback and unexpected errors are recorded too; rate-limited requests are not turns | Unit tests for every outcome; a live chat creates a correct row            | 1      |
| INF-101 | `/api/events` endpoint (Zod-validated, rate-limited, `sendBeacon`-friendly) + small client `track()` helper wired to the chat, floating buttons, product cards and inventory search                                                                                                                                                                                                                                                                                                                                        | Unit tests; events appear during a manual walkthrough                      | 0.75   |
| INF-102 | 👍/👎 on each assistant answer (localized EN/HI/MR, one vote per answer, changeable)                                                                                                                                                                                                                                                                                                                                                                                                                                       | Vote stored; dictionary parity tests pass                                  | 0.5    |
| INF-103 | Status history for leads and tickets — implemented as **database triggers** in migration 0005 (captures changes from the inbox, the agent or SQL alike); existing rows backfilled and flagged `backfilled`                                                                                                                                                                                                                                                                                                                 | Status change writes a history row                                         | 0.25   |
| INF-104 | Privacy policy update (EN/HI/MR): what is measured, no IPs, Langfuse as processor with masking, 12-month retention                                                                                                                                                                                                                                                                                                                                                                                                         | Page updated                                                               | 0.25   |

### Phase B — OpenTelemetry + Langfuse (2.5 days)

| ID      | Task                                                                                                                                                                                                                                                     | Done when                                                                         | Effort |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------ |
| INF-105 | `instrumentation.ts` with `NodeSDK` + `LangfuseSpanProcessor`; `registerTelemetry(new LangfuseVercelAiSdkIntegration())`; `experimental.instrumentationHook` in `next.config` (required on Next 14.2); no-op when keys are absent                        | Local chat appears in Langfuse; build and tests pass without keys                 | 0.5    |
| INF-106 | **PII masking** in the span processor: phone numbers (all Indian formats), customer names captured by tools, email addresses                                                                                                                             | Unit tests on the mask function; a manual trace with a test phone shows `[PHONE]` | 0.5    |
| INF-107 | `telemetry.functionId` on every AI call (`chat.turn`, `lang.detect`, `content.translate`, `search.relevance`, `intent.classify`); trace attributes via `propagateAttributes` in the route (session = conversation ID, tags = locale/env, prompt version) | Traces grouped per conversation; each call type filterable                        | 0.5    |
| INF-108 | Serverless flush: `waitUntil(spanProcessor.forceFlush())` via `@vercel/functions` after each request/stream                                                                                                                                              | No missing spans across 20 test chats on a preview deployment                     | 0.25   |
| INF-109 | Link DB ↔ Langfuse: store `trace_id` in `chat_turns`; Insights page links to the trace. Send 👍/👎 to Langfuse as a score via `IQualitySignalSink`                                                                                                       | Clicking a turn opens its trace; scores visible in Langfuse                       | 0.5    |
| INF-110 | Quota guard: Langfuse free tier is a **hard cap** (tracing stops silently at 50k units). Add configurable sampling for high-volume calls (translation, relevance) and show monthly unit usage estimate on the Insights page                              | Sampling env var works; usage estimate shown                                      | 0.25   |

### Phase C — Quality loop (1.5 days)

| ID      | Task                                                                                                                                                                                                                                                      | Done when                                             | Effort |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------ |
| INF-111 | Nightly job `/api/cron/nightly` (one Vercel cron; Hobby crons run at most daily): intent classification for yesterday's conversations (LLM, structured output, batched), raw-event retention cleanup, existing health ping                                | Intents filled; job idempotent and tested             | 0.5    |
| INF-112 | AI-graded answer quality on a **daily sample** (e.g. 10% of turns, capped): groundedness, language match, policy compliance (no exact prices, no competitor links). Uses a free model; results stored as Langfuse scores and in DB                        | Scores visible; cap respected                         | 0.5    |
| INF-113 | Regression set from production: mark a bad trace in Langfuse → add to a dataset → exported to `src/evals/regression/*.json` → run by the eval suite; GitHub workflow runs real-LLM evals **nightly / on demand** (not on every PR, to protect free quota) | One real failure captured as a passing-after-fix test | 0.5    |

### Phase D — Free-tier efficiency (2.5 days)

| ID      | Task                                                                                                                                                                                                                                               | Done when                                                                       | Effort |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------ |
| INF-114 | Model chain: Gemini **Flash-Lite** primary (env only), Mistral free tier as fallback (new provider package + key), several Groq models (separate quotas)                                                                                           | Failover evals pass; live chat on each model verified                           | 0.5    |
| INF-115 | Move FAQs from the system prompt into knowledge retrieval (re-ingested from the FAQ table on save)                                                                                                                                                 | Prompt ~35% smaller (measured); FAQ questions still answered correctly in evals | 0.75   |
| INF-116 | Send only the recent conversation window to the model; detect language once per conversation unless it changes                                                                                                                                     | Token-per-turn drop measured in `chat_turns`                                    | 0.25   |
| INF-117 | **Semantic cache** for self-contained questions (hours, EMI, location…): embedding similarity + an LLM check that the cached answer fits; bypassed for anything involving stock, prices or personal details; invalidated when settings/FAQs change | Cache hit rate visible; no stale answers in tests                               | 1      |

### Phase E — Insights page & launch (2 days + 4–8 week window)

| ID      | Task                                                                                                                                                                              | Done when                                        | Effort  |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------- |
| INF-118 | Admin **Insights** page (EN/HI/MR): KPI cards with week-over-week change, conversation funnel, latency and failover charts, language mix, unmet demand, top questions; CSV export | Owner can read it on a phone                     | 1.5     |
| INF-119 | Pre-launch check: staging walkthrough of every event and outcome; verify masking; acceptance items A1/I1 via PageSpeed                                                            | Checklist signed off                             | 0.5     |
| INF-120 | **Launch + measurement window** (4–8 weeks): weekly 15-minute review (KPIs, worst 5 traces → regression set), Rahul keeps lead statuses current                                   | Weekly notes in `docs/05-planning/launch-log.md` | ongoing |

### Phase F — Optional, after launch (2 days)

| ID      | Task                                                                                                                                                           | Done when                          | Effort |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------ |
| INF-121 | Grafana Cloud (free) via OTLP: SLO dashboard (chat availability ≥ 99%, p95 first token < 3 s, error rate < 2%) + email alerts; Sentry free plan for exceptions | Alert fires on a simulated failure | 2      |

**Total build effort:** ≈ 12.5 focused days (≈ 2.5 weeks part-time), then the measurement window.

---

## 6. Sequencing

```mermaid
gantt
  dateFormat  YYYY-MM-DD
  title Phase 9 (indicative, part-time)
  section Build
  Phase 0 Decisions            :p0, 2026-09-28, 1d
  Phase A First-party metrics  :pa, after p0, 5d
  Phase B OTel + Langfuse      :pb, after pa, 4d
  Phase C Quality loop         :pc, after pb, 2d
  Phase D Free-tier efficiency :pd, after pa, 4d
  Phase E Insights + pre-launch:pe, after pc, 3d
  section Launch
  Measurement window           :pw, after pe, 42d
  Phase F Grafana + Sentry     :pf, after pe, 3d
```

Phase A goes first because it is the permanent record: everything after launch depends on it. Phase D can run in parallel with B/C.

---

## 7. Testing strategy

| Level          | What                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit           | TurnRecorder outcomes (answered / error / offline / aborted / rate-limited / failover), event validation, PII mask (Indian phone formats, names, emails), KPI SQL on fixture data, cache hit/miss/invalidation, sampling |
| Integration    | Migration 0005 against Supabase; RLS (anon reads 0 rows); events endpoint rate limit                                                                                                                                     |
| Evals          | Existing 30 agent evals + 26 retrieval evals must stay green; new regression set from production traces                                                                                                                  |
| Manual         | 20-chat script on a preview deployment covering every outcome; compare DB rows ↔ Langfuse traces 1:1                                                                                                                     |
| Non-functional | Recording adds < 50 ms to a turn; a Langfuse outage never affects the customer                                                                                                                                           |

---

## 8. Risks and mitigations

| Risk                                                      | Impact                        | Mitigation                                                                                       |
| --------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------ |
| Langfuse free tier is a hard cap — tracing stops silently | Blind spot late in the month  | Sampling for high-volume calls; usage estimate on Insights page; our DB still records every turn |
| PII leaves the server                                     | Privacy / DPDP breach         | Masking before export (tested), EU region, privacy policy disclosure, no IPs stored              |
| Spans lost when serverless function ends                  | Incomplete traces             | `waitUntil` + `forceFlush`; verified on preview deployment                                       |
| Free LLM quota consumed by judge/classifier               | Customers hit fallback sooner | Nightly batches, daily caps, sampling; never on the customer path                                |
| Next 14.2 instrumentation is behind an experimental flag  | Behaviour change on upgrade   | Isolated in `instrumentation.ts`; covered by a smoke check in CI                                 |
| Owner doesn't update lead statuses                        | Conversion KPI meaningless    | Agree a 2-minute daily habit; Insights page shows "leads awaiting status"                        |
| Low traffic in the window                                 | Numbers too small to publish  | Report honestly with counts, not just percentages; extend the window                             |

---

## 9. What you need to do

1. Create the Langfuse account (EU) and add the keys — INF-097.
2. Run migration 0005 in the Supabase SQL editor when asked — INF-099.
3. (Phase D) Create a free Mistral API key if we adopt it — INF-114.
4. Get the shop owner's OK on the privacy wording and agree the lead-status habit.
5. Deploy / launch — INF-120.

## 10. Deliverables for the portfolio

- ADR-011 and this plan (design reasoning).
- KPI definitions frozen before launch (methodology).
- Insights page screenshots + Langfuse trace screenshots (masked).
- Launch report with real numbers after the window — the basis for the LinkedIn post and the technical report.

---

## 11. Additions (agreed 2026-10-20)

The three "go deep" features and the must-do from the portfolio review are part of this plan.

### Phase G — LLMOps quality gate

| ID      | Task                                                                                                                                                                                                                                                                              | Status                                      |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| INF-122 | Red-team set (injection EN/Hinglish, jailbreak role-play, fake authority, exact-price pressure, competitors, PII fishing, hallucination bait, politics, unsafe CCTV, out-of-scope repair, lead without phone, abuse) + regression + scenario cases — `src/evals/quality/cases.ts` | Done                                        |
| INF-123 | AI-judge runner and gate (all critical pass, pass rate ≥ 85 %), JSON report — `pnpm eval:quality`                                                                                                                                                                                 | Done                                        |
| INF-124 | CI: `.github/workflows/ai-quality.yml` on agent PRs / nightly / manual; mocked agent evals added to `ci.yml`; branch-protection steps in `setup-llmops.md`                                                                                                                        | Done (secrets + required check: owner step) |
| INF-125 | Slow-model failover: `attemptTimeoutMs` in the fallback middleware (free tiers queued 30 s+); Groq-first default chain                                                                                                                                                            | Done                                        |

### Phase H — Owner copilot with approval and audit log (ADR-012)

| ID      | Task                                                                                                                   | Status |
| ------- | ---------------------------------------------------------------------------------------------------------------------- | ------ |
| INF-126 | Copilot agent (read tools + propose tools), proposals with diffs, atomic approve/reject, execution through services    | Done   |
| INF-127 | `audit_log` for copilot and every admin action (products, stock, leads, tickets, FAQs, reviews, settings) + Audit page | Done   |
| INF-128 | Admin Copilot page (EN/HI/MR)                                                                                          | Done   |

### Phase I — Multi-agent experiment (ADR-013)

| ID      | Task                                                                                                                                                               | Status                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| INF-129 | Router + specialists (sales, repair, CCTV, general) with one handoff per turn; `AGENT_MODE=single/multi/ab`; mode/route recorded per turn and compared on Insights | Done                                     |
| INF-130 | `pnpm experiment:agents` report generator; first small run in `docs/05-planning/experiments/`                                                                      | Done (full run: owner, quota permitting) |

### Status of earlier phases

Phase B (INF-105 – 110), C (111 – 113), D (114 – 117) and E (118) are built. INF-097 (Langfuse account), INF-099 (run migrations), INF-119 (pre-launch check on staging) and INF-120 (launch window) need the owner — see `docs/06-handover/setup-llmops.md`. Phase F (Grafana/Sentry) remains optional.

**Deviation:** "detect the language once per conversation" (INF-116, second half) was not built — telling a language change apart without calling the classifier would need keyword/script rules, which this project avoids. The history window (first half) is built.
