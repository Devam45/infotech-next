# ADR-011: Observability — OpenTelemetry + Langfuse + First-Party KPIs

**Status:** Accepted
**Date:** 2026-09

## Context

The assistant is about to launch on free-tier AI providers. We need to:

1. **Operate it** — see which model answered, how fast, how often providers fail over, and why a reply failed.
2. **Improve it** — inspect full agent traces (prompt → model → tools → answer), score answer quality, and turn bad real answers into regression tests.
3. **Report on it** — publish honest usage numbers (chats, leads, containment, conversion, satisfaction) after a 4–8 week measurement window.

Constraints: serverless runtime (Vercel functions, no long-lived process), zero budget (free tiers only), customer messages contain personal data (names, phone numbers) covered by India's DPDP Act, and the hexagonal architecture (ADR-001) keeps vendor SDKs out of `src/core/`.

## Decision

Three layers, each with one job:

| Layer            | Choice                                                                                                         | Job                                                                |
| ---------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Instrumentation  | **OpenTelemetry** (`@opentelemetry/sdk-node` in `instrumentation.ts`) + AI SDK v7 `telemetry`                  | Vendor-neutral capture of every AI call, tool call and embedding   |
| AI observability | **Langfuse Cloud, EU region** (`@langfuse/otel`, `@langfuse/vercel-ai-sdk`)                                    | Trace inspection, cost/latency per model, quality scores, datasets |
| Business KPIs    | **Our own Postgres** (`chat_turns`, `analytics_events`, `turn_feedback`, status history) + admin Insights page | The permanent record behind every published number                 |

Rules:

- `src/core/` never imports `@langfuse/*` or `@opentelemetry/*`. Per-turn metrics are derived from AI SDK step results (provider-neutral) and written through ports.
- Langfuse is optional at runtime: without keys the app behaves identically.
- Personal data is masked before any span leaves the server; no IP addresses are stored anywhere.
- Our database, not Langfuse, is the source of truth for KPIs (Langfuse Hobby keeps 30 days; the measurement window is up to 8 weeks).
- Recording never affects the customer: every write is best-effort and failures are logged, not thrown.

## Alternatives Considered

1. **Prometheus (self-hosted) + Grafana**
   Pros: industry standard for metrics, PromQL, alerting.
   Cons: pull-based — Prometheus scrapes long-running targets; serverless functions have no stable endpoint to scrape. Would need a Pushgateway plus a server to host both (not free).
   Rejected for self-hosting. The serverless-appropriate equivalent — OTel metrics over OTLP to Grafana Cloud (Prometheus-compatible storage) — is kept as an optional post-launch step for SLO dashboards and alerts.

2. **LangSmith**
   Pros: mature tracing and evaluation.
   Cons: centred on LangChain/LangGraph, which we don't use; free plan is 5k traces/month, 14-day retention, 1 seat.
   Rejected in favour of Langfuse (framework-agnostic, official AI SDK v7 integration, 50k units/month, 30-day history, 2 users, MIT-licensed and self-hostable if ever needed).

3. **Logs only (Vercel function logs)**
   Pros: zero setup.
   Cons: short retention on the Hobby plan, unstructured, no per-conversation view, nothing to compute KPIs from.
   Rejected.

4. **Langfuse as the only store**
   Pros: one system.
   Cons: 30-day history on the free plan loses launch data; product events (WhatsApp clicks, searches) and lead outcomes are business data that belong with the rest of the business data.
   Rejected — Langfuse complements, not replaces, first-party KPIs.

## Consequences

**Positive**

- Every published number has a precise definition and a permanent source (`docs/05-planning/kpi-definitions.md`).
- Backends are swappable: OTel means Langfuse could be replaced by any OTLP backend without touching application code.
- The same traces drive debugging, quality scoring and regression tests.

**Negative**

- Two places to look (Langfuse for traces, Insights page for KPIs). Mitigated by storing the trace id on each `chat_turns` row and linking to it.
- Next.js 14.2 needs `experimental.instrumentationHook` for `instrumentation.ts`.
- Langfuse's free tier is a hard cap: tracing stops silently at the monthly limit. Mitigated by sampling high-volume calls and by the first-party record, which is unaffected.

**Risks and mitigations**

- _Personal data leaves the server_ → masking function with unit tests; EU data region; privacy policy disclosure.
- _Spans lost when a serverless function ends_ → explicit flush via `waitUntil`.
- _Recording slows replies_ → writes happen after the reply stream completes and never block it.
