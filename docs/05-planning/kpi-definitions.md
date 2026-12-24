# KPI Definitions — frozen before launch (INF-098)

> **Frozen:** 24 Sep 2026, before the first production conversation is recorded.
> Every number published about this project (reports, LinkedIn, CV) must be computed exactly as defined here. If a definition ever changes, the whole measurement window is recomputed and the change is noted in this file with a date.

## Measurement window

- **Start:** the production deploy that includes migration `0005_observability.sql` (recorded in `launch-log.md`).
- **End:** start + 4–8 weeks, fixed before looking at results.
- Rows created before the start (development and testing) are excluded. Test conversations made by the team during the window are tagged by session and excluded; the exclusion list lives in `launch-log.md`.
- Days are calendar days in the shop's time zone (`shop_settings.time_zone`).

## Units

| Term             | Meaning                                                            | Table                          |
| ---------------- | ------------------------------------------------------------------ | ------------------------------ |
| **Turn**         | One customer message processed by the assistant, successful or not | `chat_turns` (one row each)    |
| **Conversation** | One chat session (one browser), across any number of days          | `conversations`                |
| **Chat handled** | A conversation with ≥ 1 turn in the window                         | `conversations` ⋈ `chat_turns` |

Turn `outcome` values:

| Outcome            | Meaning                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `answered`         | The assistant produced a reply (text and/or tool results) with no stream error                                      |
| `error`            | The reply failed mid-stream (every model in the chain failed); the customer saw the WhatsApp/phone fallback message |
| `offline_fallback` | The assistant could not start (e.g. settings unavailable); the customer got the WhatsApp/phone message              |
| `aborted`          | The customer pressed stop or left before the reply finished                                                         |

Rate-limited requests are **not** turns (they are rejected before processing and are logged, not stored).

## KPIs

| KPI                         | Formula                                                                                                                                                                                        | Notes                                                                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Chats handled**           | count of conversations with ≥ 1 turn                                                                                                                                                           |                                                                                                                                                                 |
| **Turns**                   | count of `chat_turns`                                                                                                                                                                          |                                                                                                                                                                 |
| **Answer success rate**     | turns with `outcome = answered` ÷ (turns − `aborted` turns)                                                                                                                                    | Aborted turns are the customer's choice, not a failure                                                                                                          |
| **Containment rate**        | conversations where answered turns ≥ 1 **and** failed turns (`error` + `offline_fallback`) = 0 **and** no `escalation_clicked` event with `surface = chat` in the same session ÷ chats handled | "Resolved without the owner." Escalations from other surfaces (floating WhatsApp button, contact page) don't count against it                                   |
| **Lead capture rate**       | conversations with ≥ 1 lead ÷ conversations with `classified_intent = buy`                                                                                                                     | Uses the nightly classifier (`classified_intent`), **not** `detected_intent`, which the agent sets only when it creates a lead and would make the rate circular |
| **Ticket capture rate**     | conversations with ≥ 1 ticket ÷ conversations with `classified_intent ∈ {repair, cctv_install}`                                                                                                | Same reasoning                                                                                                                                                  |
| **Conversion**              | leads whose latest status is `won` ÷ leads whose latest status ∈ {`won`, `lost`}                                                                                                               | Only closed leads; reported with the count of still-open leads                                                                                                  |
| **Time to first contact**   | median over leads of (first `lead_status_history` row with `to_status = contacted` − lead `created_at`)                                                                                        | Leads never contacted are reported separately, not dropped silently                                                                                             |
| **CSAT**                    | 👍 ÷ (👍 + 👎) over `turn_feedback`                                                                                                                                                            | Always reported together with **feedback coverage** = rated turns ÷ answered turns                                                                              |
| **First-token latency**     | p50 and p95 of `first_token_ms` over `answered` turns                                                                                                                                          | Measured server-side from request start (includes language detection) to the first text token                                                                   |
| **Total latency**           | p50 and p95 of `total_ms` over `answered` turns                                                                                                                                                | Request start to end of reply stream                                                                                                                            |
| **Failover rate**           | turns with `failover_count > 0` ÷ turns                                                                                                                                                        |                                                                                                                                                                 |
| **Model mix**               | share of answered turns by `model_id` (model that produced the final step)                                                                                                                     |                                                                                                                                                                 |
| **Tokens per turn**         | mean and p95 of `input_tokens + output_tokens` over answered turns                                                                                                                             |                                                                                                                                                                 |
| **Notional cost**           | Σ tokens × public list price of the serving model, from the dated price table in the report                                                                                                    | "Notional" because free tiers were used                                                                                                                         |
| **Cache hit rate**          | turns with `cache_hit` ÷ answered turns                                                                                                                                                        | From Phase D onward                                                                                                                                             |
| **Zero-result search rate** | `inventory_search` events with `result_count = 0` ÷ all `inventory_search` events                                                                                                              |                                                                                                                                                                 |
| **Language mix**            | share of chats handled by conversation `language`                                                                                                                                              |                                                                                                                                                                 |

**Added 24 Dec 2026** (new numbers; none of the definitions above changed). Page views are recorded only from the release that adds them:

| KPI              | Formula                                                              | Notes                                                                                                 |
| ---------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Visits**       | distinct `session_id` over `page_viewed` events                      | One browser tab; a person with two tabs counts twice. Robots that run the page's scripts are included |
| **Pages opened** | count of `page_viewed` events                                        | Public pages only, never admin or login                                                               |
| **Contact rate** | visits with ≥ 1 `escalation_clicked` event from any surface ÷ visits | A tap on WhatsApp or call, not a message received                                                     |
| **Source**       | host name of the other website on the visit's first page             | Apps and typed addresses don't say, so they count as "Direct or unknown"                              |

## Reporting rules

1. Always show the **count** next to a percentage ("31 of 44 chats, 70%"), never a percentage alone.
2. Report the window dates and total turns with every number.
3. Round percentages to whole numbers; latencies to 0.1 s.
4. Numbers that depend on the owner's input (conversion, time to first contact) are labelled as such.
