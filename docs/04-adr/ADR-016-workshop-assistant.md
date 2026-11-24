# ADR-016: Workshop assistant — shop memory from confirmed repairs, evidence-cited answers

**Status:** Accepted. On hold since 2026-11-09: the writer failed its quality gate and the project
stays on free models (item 4).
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
4. **Its own model settings** (`WORKSHOP_MODELS`, `WORKSHOP_WRITER_MODELS`, `WORKSHOP_VIDEO_MODEL`):
   `gpt-oss-120b` reads the owner's note and drafts the record, and `gemini-3.6-flash` writes the
   answer. Wrong answers are this feature's failure. `gpt-oss-120b` kept getting repairs wrong as the
   writer (a continuity test with the charger connected, an invented part number), and prompt changes
   only moved the faults around, while 27 answers from `gemini-3.6-flash` gave no dangerous advice
   (`docs/05-planning/capacity.md`). The price is speed and availability: about 12 s an answer against
   4–6 s, which Devam accepted for Rahul on 2026-11-07, about 1 call in 4 refused on the free tier,
   and 20 requests a day. **This choice stands only if its full quality gate passes.** It didn't: on
   2026-11-09 the full gate passed 15 of 16 cases but failed a critical one, and the rule set before
   that run allowed no more prompt changes after it. Devam chose to stay on free models rather than
   pay for a stronger writer, so **the assistant is on hold**: the backend was merged on 2026-11-24
   (#120), but nothing uses it yet: its routes are owner-only and no screens are built. It resumes when a newer free model passes the same gate,
   unchanged. Trying one is a change to `WORKSHOP_WRITER_MODELS` (Google, Groq or Mistral), then the
   gate. It also amends
   the design's "must not share the customer chat's allowance": `gpt-oss-120b` is the chat's main
   model. The separate model first chosen, `gpt-oss-20b`, was fast but broke the rules on hard cases,
   and on 2026-11-04 it recommended a modded BIOS file from the evidence. When the shared limit is
   hit, the chat moves to its fallback chain and the reading to Gemini, so neither stops.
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
13. **An answer starts from what he observed** (adds to the design's answer): the model first writes
    what his observations prove or don't prove on this device, and the answer shows that note. With
    "nothing specific" first in its output, the model decided it and the order of causes before
    weighing anything, and kept leaving out what the evidence said about his observations
    (2026-11-05: a monitor test that clears the GPU, a board with no speaker).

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
- **A model the chat doesn't lean on.** `gpt-oss-20b` passed on dangerous advice (decision 4).
  `qwen3.8-27b` allows 1,000 output tokens a minute, about one answer, and failed to return valid
  JSON. `gemini-3.6-flash` allows 20 requests a day, too few to read every note as well. The other
  free Gemini models either answered "high demand" on 2026-11-04 or, like `gemini-3-flash-preview` at
  4–30 s a call, are too slow.
- **A review pass by the same model.** A second call that checks an answer and corrects it, tested
  on saved gate answers on 2026-11-05 before building anything. It fixed 2 of 5 faulty answers, kept
  an invented part number it was told to remove, and added 2 new mistakes, for about 2.6K more tokens
  and 3 s per ask.
- **`gpt-oss-120b` writing the answers.** The fastest free writer, at 4–6 s, but in gate run 9 on
  2026-11-05 it had real faults on 5 critical cases, and graded runs had sat at 10 to 13 of 16 since
  the second.
- **A stronger paid writer,** such as `gemini-3.1-pro-preview`: about $12 a month at 20 answers a
  day (estimate), quality and speed unmeasured. Declined on 2026-11-09, as the project stays on
  free tiers.
- **Filtering evidence ids out of the note in code.** It breaks the project's no-keyword rule, and a
  BIOS key such as "F9" looks just like an id, so it would damage correct answers.

## Consequences

- An answer can only be as current as the free search allowances allow: about 30 web searches and
  90 video searches a day, and 15 video moments of up to 30 minutes.
- Shop memory starts empty; until records accumulate, answers lean on forums, videos and general
  knowledge, labelled as such.
- Each ask makes up to 5 Prompt Guard calls, on the same model as customer-message screening (30
  requests a minute); bursts above that leave snippets unscreened, with the composer rule as the
  second layer.
- The workshop and the customer chat share `gpt-oss-120b`'s free 8K tokens a minute and 200K a day.
  They rarely collide at today's traffic; a busy chat day can push the reading onto Gemini, which
  spends the writer's allowance, and a paid Groq tier removes that.
- `gemini-3.6-flash` allows 20 requests a day per Google project, failed calls included, shared by
  the writer, reading failover and video moments. That's about 15 answers a day at the measured
  refusal rate, and a full gate uses all of it, so a gate runs its critical cases first. Free-tier
  inputs may be used to improve Google's products (item 11); a paid writer needs its own Google
  project and key, because keys inherit their project's billing.
- **The writer has no backup yet.** A refused call shows `workshop_unavailable` and the owner asks
  again. What Rahul gets on a refusal must be decided before the screens ship.
- The quality gate's judge (18 calls a full run) uses only `gemini-3-flash-preview`, so the writer
  can't grade itself or spend its own allowance. It is the writer's model family, and it can miss
  faults, so a gate run's answers are also read by hand. A preview model can be withdrawn; the gate
  then goes inconclusive until `WORKSHOP_JUDGE_MODELS` names another. CI needs its own Google project
  so a run can't use up production's allowance.
- A full gate run costs about 25K Groq tokens to read, an eighth of `gpt-oss-120b`'s daily limit.
- Rules alone don't hold on these models: answers vary between runs even at temperature 0, and a rule
  in the system prompt was still broken about 1 run in 3. The rules that matter most are repeated as
  the prompt's last line, and a swollen battery's warning is given word for word.
- Checks can still be wrong (a backwards swap test, a voltage reading with the power off) in some
  runs, and an AI judge can miss them, so the gate grades soundness separately (`checksSound`) and
  its result is not proof. A review pass by the same model doesn't fix this (see above), and neither
  does higher reasoning effort: at `high`, 5 of 8 streamed answers failed to parse
  (`docs/05-planning/capacity.md`).
- One more model setting and three more env-driven budgets to watch in capacity reviews.
