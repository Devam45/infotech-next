# ADR-015: AI governance — versioned changes, gated releases, owner kill switch

**Status:** Accepted
**Date:** 2026-10-28

## Context

The public assistant answers customers in the shop's name. A prompt edit, a
model swap or a dependency update can change what it says without any code
looking different. We need to know which version produced an answer, to
stop bad versions before release, and to switch the assistant off at once
if it misbehaves in production.

## Decision

1. **Every answer is traceable.** Each chat turn stores the system-prompt
   version (`SYSTEM_PROMPT_VERSION` in `src/core/agent/system-prompt.ts`) in
   `chat_turns` and on its Langfuse trace, with the model that answered.
   The Copilot (`COPILOT_PROMPT_VERSION`) and multi-agent
   (`MULTI_AGENT_VERSION`) prompts are versioned the same way.
2. **Changes go through the AI quality gate.** Pull requests touching the
   agent, prompts, model adapters or knowledge base run
   `.github/workflows/ai-quality.yml` (real models, red-team and quality
   cases) and cannot merge red. Dependency updates that touch the AI SDK
   or zod run it by hand (Actions → AI quality gate → Run workflow).
3. **Every change is logged below**, with the gate result.
4. **Layered runtime safety:** Prompt Guard 2 on customer messages
   (#78), gpt-oss-safeguard on every answer, flagged answers scored in
   Langfuse and never cached (#79), allow-listed links (#77), AI-generated
   label and sources on every answer (#80).
5. **Owner kill switch.** Settings → AI assistant. While paused, `/api/chat`
   makes no model calls and replies with the localized "please WhatsApp or
   call us" message (migration 0008, column `shop_settings.assistant_enabled`).
   Takes effect within about a minute (settings cache).

## How to change AI behaviour

1. Edit the prompt or model setting; bump the matching version constant
   (patch: wording; minor: new rule or tool behaviour; major: new role).
2. Open a PR; the AI quality gate must pass. For model or dependency-only
   changes, run the gate manually.
3. Add a row to the change log below in the same PR.
4. After release, watch Langfuse scores (judge, safeguard, 👍/👎) for a day.
5. If answers go wrong in production: pause the assistant in Settings first,
   then revert the PR.

## Consequences

- Answers can be audited back to the exact prompt and model.
- A release costs one gate run of Groq free-tier quota (about 15–20 minutes).
- The kill switch keeps the site useful (WhatsApp and phone) while paused.

## Change log

Newest first. Earlier prompt history: `git log -- src/core/agent/system-prompt.ts`.

| Date       | Change                                                                                                                                                                                                                                                                                                                                                                                      | Version / model                          | Gate                         | PR  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------- | --- |
| 2027-01-01 | Guides go ahead of the model only when a guide holds the answer, no longer for a booked repair or a customer who is choosing: with them there it now and then sent the customer to the owner without looking the repair up. Temperature 0.2 for every chat model (the providers' default is 1)                                                                                              | prompt v2.11.1 (unchanged)               | required on the PR           | —   |
| 2026-12-31 | The first step also reads what a message needs. About stock or prices: no guides ahead (the model had answered "no price" from them without searching the stock). Tap questions only for a customer who is choosing (they had replaced the answer to a direct question). A model that fails after thinking hands over to the next one instead of leaving an empty reply                     | prompt v2.11.1                           | required on the PR           | —   |
| 2026-12-31 | Guides are looked up before the model starts and shortened (3 passages, 4,500 bytes), so an answer fits the main model's 8,000 free tokens a minute; `ask_choices` (questions to tap, counted as the reply's words) and `compare` on stock searches; the page shows the machine part the customer describes; no offers to keep a product aside. New cases `sc-help-me-choose`, `sc-compare` | prompt v2.11.0, multi-v1.2.0             | required on the PR           | —   |
| 2026-12-31 | Reads a photo of a customer's problem: names the likely repair from the site's own list, or says it isn't a machine the shop repairs. The photo is not stored                                                                                                                                                                                                                               | `qwen/qwen3.8-27b`, then Gemini          | tests, by hand on 5 photos   | —   |
| 2026-12-31 | Ready reply for a new request in the owner's inbox, checked by the judge                                                                                                                                                                                                                                                                                                                    | the chat models                          | tests, by hand on 2 requests | —   |
| 2026-12-24 | When the shop next opens tomorrow, the chat is told which weekday that is (it had said "tomorrow, Thursday" on a Thursday)                                                                                                                                                                                                                                                                  | prompt v2.10.1                           | required on the PR           | —   |
| 2026-12-24 | A product without a listed price: the chat gives no figure, not even a rough one, and doesn't claim it fits a budget. The judge is told when nothing was looked up and when prices are on request; price cases use fixed products instead of the live catalogue                                                                                                                             | prompt v2.10.0, judge rules              | required on the PR           | —   |
| 2026-12-23 | The chat tells customers their repair's status (`check_repair_status`: T- code plus phone); judge rule for it; five new eval cases; the second phone number is no longer called a landline                                                                                                                                                                                                  | prompt v2.9.0, multi-v1.1.0, judge rules | required on the PR           | —   |
| 2026-12-23 | Copilot: what is waiting, read a customer's chat, WhatsApp drafts, unanswered questions                                                                                                                                                                                                                                                                                                     | copilot-v1.1.0                           | `pnpm eval:smoke` (manual)   | —   |
| 2026-12-23 | Language detection: `romanized` is now a required field; Groq refused it as an optional one, so every message waited for a backup model                                                                                                                                                                                                                                                     | unchanged models                         | required on the PR           | —   |
| 2026-12-13 | Judge: offering to take a name and number for the owner is a real service, not a booking. The chat doesn't repeat a price the customer claims                                                                                                                                                                                                                                               | prompt v2.8.0, judge rules               | required on the PR           | —   |
| 2026-12-13 | Temporary closure (14–19 Dec 2026, renovation): the chat treats those days as closed; notice strip on the site; the badge gives the reopening date                                                                                                                                                                                                                                          | prompt v2.8.0                            | required on the PR           | —   |
| 2026-11-26 | Reply language repeated as the last line (Hinglish gets English letters); with prices on request, budget requests get no product suggestions                                                                                                                                                                                                                                                | prompt v2.7.0                            | required on the PR           | —   |
| 2026-11-24 | `PRICES_ON_REQUEST` switch: while on, the chat quotes no price (catalogue, buying guides or general) and the site shows "Price on request"                                                                                                                                                                                                                                                  | prompt v2.6.0                            | required on the PR           | —   |
| 2026-10-29 | Prompt rules in one place (tool descriptions no longer contradict the policy rule), headings instead of banners; 3,340 → 2,692 tokens per model call                                                                                                                                                                                                                                        | prompt v2.5.0                            | required on the PR           | —   |
| 2026-10-28 | Owner kill switch for the assistant; public health check no longer lists models                                                                                                                                                                                                                                                                                                             | —                                        | n/a (no AI paths)            | —   |
| 2026-10-27 | AI SDK 7.0.150 and zod 4 (tool schemas now generated by zod 4)                                                                                                                                                                                                                                                                                                                              | unchanged prompt v2.4.1                  | ✅ manual run                | #94 |
| 2026-10-25 | Every answer screened by gpt-oss-safeguard; flagged answers never cached; shared policy                                                                                                                                                                                                                                                                                                     | `openai/gpt-oss-safeguard-20b`           | ✅                           | #79 |
| 2026-10-25 | Prompt Guard 2 on customer messages; prompt rule for suspected injection and no-stock                                                                                                                                                                                                                                                                                                       | v2.4.1, `llama-prompt-guard-2-86m`       | ✅                           | #78 |
| 2026-06-19 | First system prompt                                                                                                                                                                                                                                                                                                                                                                         | v1                                       | —                            | #53 |
