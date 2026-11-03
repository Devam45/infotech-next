# ADR-016: Workshop assistant — shop memory from confirmed repairs, evidence-cited answers

**Status:** Accepted
**Date:** 2026-11-03
**Design:** `docs/03-design/workshop-assistant-design.md` · **Plan:** `docs/05-planning/workshop-assistant-plan.md`

## Context

Rahul runs the shop alone. When a repair stumps him he searches YouTube and forums, relies on his
own experience, and sometimes asks ChatGPT. None of those knows what he has already fixed, and
nothing he learns at the bench is kept. The workshop assistant is an owner-only helper in the admin:
he types the device and symptom, and it answers with likely causes for that exact model, drawing
first on his own past repairs. Success means he uses it daily instead of YouTube and ChatGPT; wrong,
generic or slow answers would make it a failure.

## Decision

1. **Shop memory is confirmed repair records only.** When a job ends, the owner types one line about
   what fixed it; the AI drafts a record (device, symptom, cause, fix, parts, ruled out, sources),
   and only records he confirms are stored and searched. No fine-tuning (ADR-008): learning is
   retrieval. Records hold device and problem only; contact details are masked before storage.
2. **Source labels are derived, not claimed.** Every search result gets an id (`R#` his repairs,
   `F#` forum/web, `V#` video). The model cites ids per cause; the code turns cited ids into labels
   and links. A cause that cites nothing, or only ids that don't exist, is labelled general
   knowledge. "Your repairs" can only appear when a real record backs the cause.
3. **Search on free tiers:** Tavily for forums and the web, the YouTube Data API for videos, and a
   Gemini model reading a YouTube link for "find the fix in this video" (on tap only). Result pages
   are never fetched by our server; web snippets pass the Prompt Guard model first and are treated
   as data, not instructions.
4. **Its own model chain** (`WORKSHOP_MODELS`, `WORKSHOP_VIDEO_MODEL`), none of them in the customer
   chat's chain, so the two never share a model's free allowance. Chosen by measurement on
   2026-11-03 (`docs/05-planning/capacity.md`).
5. **Daily budgets** per search service, enforced with the existing sliding-window rate limiter over
   24 hours (Upstash when configured). When a budget or service runs out, the answer says which
   source is unavailable and still comes from memory and general knowledge.
6. **Memory search** ranks by meaning (pgvector, 768-dim Gemini embeddings) plus a model-number
   similarity term (pg_trgm `word_similarity`), weighted by `WORKSHOP_MODEL_MATCH_WEIGHT`. Records
   are embedded by their fault (device type, symptom, cause, fix), not their model name, so a
   different fault on the same model can't pass as "Seen before"; the model still ranks through the
   model-number term. The minimum similarity (`WORKSHOP_MEMORY_MIN_SIMILARITY`, 0.64) is calibrated
   by `src/evals/retrieval/repair-memory.eval.ts`.
7. **Privacy and retention:** jobs link to an Inbox ticket by id; deleting a customer's data deletes
   their tickets and, by cascade, their workshop jobs, while the anonymised records stay. The data
   export lists their jobs. Jobs are deleted 60 days after their last activity (pg_cron); records
   are kept.
8. **Photos are not in v1:** no free model on this project both accepts images and keeps inputs out
   of training (measured 2026-11-03). Adding photos is a new task once one does.
9. **Governance as ADR-015:** `WORKSHOP_PROMPT_VERSION` on every trace, changes logged in ADR-015,
   and the workshop has its own AI quality gate (`.github/workflows/workshop-quality.yml`,
   `pnpm eval:workshop`): 16 cases on fixed evidence and a calibrated judge
   (`WORKSHOP_JUDGE_MODELS`, a different model family, with no fallback onto the live chat's
   models). It runs only when workshop code changes, never with the customer-chat gate, and PR runs
   keep every critical case plus a sample (`EVAL_SAMPLE`).
10. **The model question never blocks a useful answer** (amends the design's "asks once"): the
    owner is asked for the exact model only when nothing about the device is known. When a brand is
    known, it answers straight away and flags `modelNeeded`, so the screen can offer "add the exact
    model for a sharper answer". Measured models asked even when the brand was enough (for example,
    "CP Plus DVR, one channel dark"), which only delayed answers.
11. **What reaches the AI providers** (amends the design's "device and symptom only"): the owner's
    note and a ticket's description go to Groq and, on failover or for embeddings, to free-tier
    Google, after phone numbers and emails are masked. Names are not machine-detected, so the
    screen asks the owner not to type customer names, and records never hold customer details. This
    is the same basis the customer chat already uses. If the shop outgrows free tiers, a paid tier
    with no training on inputs removes the remaining exposure without code changes (env only).
12. **Every missing source is named:** shop memory, forums or videos that couldn't be searched come
    back as `unavailable`, and the composer is told what wasn't searched, so "no evidence" is never
    mistaken for "nothing exists".

## Alternatives considered

- **Gemini grounding with Google Search.** Not on the free tier for Gemini 3 models; free only on
  the older 2.5 Flash and Flash-Lite (500 a day; 2.5 Flash shuts down on 2026-12-01). Its terms
  also require Google's search suggestions to be shown with every grounded answer and forbid mixing
  other content into it, which rules out one answer combining his repairs, forums and videos.
- **Groq browser search.** Billed per request ($5 per 1,000), with no free allowance.
- **Brave Search API.** The free plan was withdrawn for new users in 2026.
- **Fine-tuning on past repairs.** Too little data, no way to correct one bad example, and no
  source to show (ADR-008).
- **Letting the model label its own sources.** Rejected: a confident label with nothing behind it
  is exactly the "wrong" failure this feature must avoid.

## Consequences

- An answer can only be as current as the free search allowances allow: about 30 web searches and
  90 video searches a day, and 15 video moments of up to 30 minutes.
- Shop memory starts empty; until records accumulate, answers lean on forums, videos and general
  knowledge, labelled as such.
- Each ask makes up to 5 Prompt Guard calls, on the same model as customer-message screening (30
  requests a minute); bursts above that leave snippets unscreened, with the composer rule as the
  second layer.
- One more model chain and three more env-driven budgets to watch in capacity reviews.
