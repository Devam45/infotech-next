# Workshop Assistant — Design

> **Status:** Approved by Devam (2026-11-03). Amended the same day with two decisions recorded in
> ADR-016 (items 10 and 11): the model question never blocks an answer, and what reaches the AI
> providers.
> **Audience:** Whoever plans and builds the feature
> **Companion docs:** `agent-design.md` (customer agent), ADR-008 (RAG over fine-tuning), ADR-012 (owner copilot, human in the loop), ADR-015 (AI governance), `docs/06-handover/owner-guide.md`

**Marks used below:** **(Devam)** means Devam decided it in the brainstorm. **(call)** means the
author decided it without asking; these are listed again in section 10 for review. Everything else
follows from those two.

---

## 1. Why

Rahul runs Infotech Systems and Solutions alone, with no employees. Customers reach him by WhatsApp,
calls and walk-ins. When a repair stumps him, he looks for the fix on YouTube and forums, leans on
his own experience, and sometimes asks ChatGPT. None of those knows what he has already fixed, and
nothing he learns at the bench is kept.

The workshop assistant is a repair helper for Rahul inside the Owner dashboard. He types the device
and the symptom. It answers with the likely causes for that exact model, each with the check that
proves it, drawing first on his own past repairs and then on forums and YouTube. When the job is
done, one typed line becomes a **repair record** (a root-cause record: device, symptom, cause, fix,
what was ruled out), which it reuses for similar problems later.

**Success (Devam): Rahul uses it daily instead of YouTube and ChatGPT.**

It is also a portfolio piece for AI-engineering roles (retrieval, tool use, feedback loops,
evaluation), but shop value comes first (Devam: "prefer features that help the shop").

### Terms

- **Job:** one diagnosis, from the first question to Confirm (or abandonment). Holds the device, the
  messages, the suggested causes and his taps on them. Optionally linked to an Inbox repair.
- **Repair record:** the confirmed outcome of a job. Device and problem only, never customer details.
- **Shop memory:** all confirmed repair records. The only thing the assistant "learns" from.

## 2. Goals

1. **Accurate and specific** to the exact model, with every suggestion tied to where it came from. (Devam: "very accurate")
2. **Learns from his feedback:** taps during the job, and the confirmed record after it. (Devam)
3. **Builds shop memory with almost no effort:** one typed line and a Confirm. (Devam: typing, no voice notes)
4. **Reuses that memory** for similar problems ("Seen before"). (Devam)
5. **As quick to reach as ChatGPT:** its own home-screen icon. (Devam: option A)
6. **Fast enough** that he doesn't reach for YouTube instead. (Devam)

## 3. Anti-goals

What would make it a failure even if it technically works. Devam: _"if it gives wrong or generic
answers, or is slow."_

- **Wrong:** a confident cause with nothing behind it, or an unconfirmed guess entering memory.
- **Generic:** advice that would fit any laptop ("update your drivers", "contact the manufacturer") presented as an answer.
- **Slow:** waiting longer than a YouTube search would take.

Also (call): passing on risky forum advice without a warning, inventing part numbers, or putting a
customer's name or number into a record.

## 4. Non-goals (v1)

- Voice input. (Devam)
- The website's customer chat does not use shop memory. (call; Devam didn't object to the mockups)
- No fine-tuning. Learning means retrieving confirmed records (ADR-008).
- No changes to stock, prices or customers; Copilot already handles stock. Its only write outside its
  own tables: **Confirm** on a job started from Inbox marks that repair Completed.
- Not a general chatbot. Device, repair and setup questions are in scope; anything else gets a short
  "this is for repairs". (call)

## 5. Constraints

- **Free tiers and open-source tools only.** (Devam)
- **Nothing hardcoded, no keyword or rule-based logic.** (Devam) Behaviour comes from prompts,
  structured outputs, retrieval and the model's judgement. Models and limits come from environment
  variables, like the existing model lists (`src/infrastructure/model-specs.ts`).
  (call) Fuzzy matching of model numbers in retrieval (pg_trgm similarity, so "fq5111tu" finds
  "15s-fq5111TU") is a ranking signal, not a rule. It is flagged here in case Devam counts it as
  keyword logic.
- **House architecture:** hexagonal (ports, adapters, core; enforced by ESLint), the DI container,
  `checkOwner` on every route, Upstash rate limits, tables readable only by the service role (like
  migrations 0005–0010), versioned prompts and the AI quality gate (ADR-015). The workshop's core
  folder must be added to the `paths` in `.github/workflows/ai-quality.yml`.
- **Admin CSP:** the strict nonce CSP on /admin allows images only from self, `data:`, `blob:` and
  Supabase. Showing YouTube thumbnails needs `https://i.ytimg.com` in `img-src`; otherwise, no
  thumbnails.
- **Privacy (WS1, DPDP):**
  - Records hold device and problem only. Names, phone numbers and emails are scrubbed before
    drafting (the error log's `scrub` does the same job today).
  - A job links to its Inbox repair by id only. Deleting a customer's data in **Privacy requests**
    clears that link; the record stays.
  - Text sent to free-tier Gemini may be used by Google to improve its products. Requests carry
    the owner's note and the device details with phone numbers and emails masked; names can't be
    machine-detected, so the screen asks him not to type customer names (amended, ADR-016 item 11).
  - Photos (see 6.2) can show a customer's screen or files, so (call): photos go only to a model
    whose free tier does not use inputs for training, and they are deleted when the job closes. If no
    free model meets both, v1 ships without photos.
- **Web pages are untrusted input.** Pages are fetched by the search provider, never by our server
  (no server-side fetching of arbitrary URLs). Page text can't trigger actions, and instructions
  inside it are ignored. (call)

### Free services (checked 2026-11-03; recheck before building, free tiers change)

| Need                          | Service                                       | Free allowance                                                                        | Fit                                                                |
| ----------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Forum and web search          | Tavily                                        | 1,000 credits a month, no card; basic search 1 credit, extract 1 credit per 5 pages   | About 33 searches a day; enough for one shop with a per-job budget |
| Video search                  | YouTube Data API v3                           | `search.list`: 100 calls a day (its own bucket); other calls share 10,000 units a day | Enough                                                             |
| Find the moment in a video    | Gemini, with a YouTube URL as input           | Preview, no charge; up to 8 hours of YouTube video a day on the free tier             | On tap only                                                        |
| Read a forum page             | Gemini URL context tool, or Tavily extract    | URL context is free (page text counts as input tokens)                                | Builder's pick                                                     |
| Answers, drafting, embeddings | The Groq and Gemini free tiers already in use | —                                                                                     | Shares one model with the customer chat (6.6, ADR-016 item 4)      |

**Rejected:**

- **Gemini grounding with Google Search.** It isn't on the free tier for Gemini 3 models; it's free
  only on the older 2.5 Flash and Flash-Lite (500 requests a day, and 2.5 Flash shuts down on
  2026-12-01). Its terms also require Google's search suggestions to be shown with every grounded
  answer and forbid mixing other content into it. That conflicts with one answer that combines his
  repairs, forums and videos.
- **Groq browser search.** Billed per request ($5 per 1,000), with no free allowance found.
- **Brave Search API.** The free plan was withdrawn for new users in 2026 (sources disagree on the details).

Sources: the Gemini pricing, Google Search grounding, video understanding, deprecations and terms
pages (aistudio.google.com/docs); YouTube quota costs (developers.google.com/youtube/v3/determine_quota_cost);
Tavily API credits (docs.tavily.com); Groq browser search docs (console.groq.com/docs/browser-search).

## 6. How it works

Mockups of these screens were reviewed in the brainstorm; they used example data.

### 6.1 Getting there (Devam: option A)

- **Its own Workshop icon** on his home screen, next to ChatGPT and YouTube, opening straight to the
  text box. This needs a second web app manifest (start URL `/admin/workshop`, its own `id`) beside
  the existing `src/app/admin.webmanifest`.
- Inside the Owner dashboard, a **Workshop** tab in the phone bottom bar, with **Chats** moving under
  **More** (part of the option as shown). The desktop sidebar gets the same entry.
- Each repair in **Inbox** gets a **Diagnose** button. It opens a job with the device and the
  customer's description filled in.
- Unverified: on an iPhone, a second home-screen icon may ask him to sign in once more.

### 6.2 Asking

- He types the way he'd text, for example _"hp 15s fq5111tu dead. no charging light. tried other
  charger, battery out, same"_. No voice notes. (Devam)
- What he says he has already tried counts as ruled out.
- If nothing about the device is known, it asks once, briefly, for the exact model. If only a brand
  is known, it answers at once and offers "add the exact model for a sharper answer" (amended,
  ADR-016 item 10).
- Optional photo of an error screen, the model sticker or the board, under the privacy rule in 5. (call)
- It replies in the language he writes in, with technical terms in English. (call)

### 6.3 The answer

Shown in this order:

1. **Seen before:** matching confirmed records, for example _"Seen before · 2 jobs: DC-in cable
   replaced both times"_. Only his confirmed records can carry this label.
2. **Up to three likely causes**, most likely first. Each has:
   - the **check** that confirms or rules it out, given before any part is swapped;
   - **source labels:** _Your repairs_, _Forum_, _Video_ or _General knowledge_, with links;
   - **Found it** and **Ruled out** buttons. (call: these replace "Worked / Didn't work", because a check finds a cause rather than "working")
3. **How sure:** based on how many independent sources agree (_"fairly sure: your 2 repairs and 1
   forum thread agree"_), not on the model rating itself.
4. **Warnings** on risky advice (bypassing a charging chip, a swollen battery, flashing a BIOS from a
   forum file) instead of passing it on as if it were safe.
5. **Videos:** relevant YouTube results. **Find the fix in this video** runs only when he taps it, and
   returns the moment (_"6:05: replaces the DC-in cable"_) with a link that opens there.
6. **When there's little to go on,** it says _"Nothing specific found"_ first and labels anything not
   specific to the model as general.

He can add what he found (**Add what you found…**, as text or a photo), and the ranking updates.

### 6.4 Closing the job: the repair record

- One box: **What fixed it?** He types a line in his own words (_"dc cable replaced, pin was burnt"_).
- The AI drafts the record from the whole job: device and type, symptom, root cause, fix, parts,
  ruled out, and what helped (sources and links).
- He taps **Confirm**, or edits a word first.
- **Only confirmed records become shop memory.** Skipped or abandoned jobs never teach it.
- For a job started from Inbox, **Confirm** also marks that repair Completed. This is written to the
  audit log, like every other admin change.
- (call) Records are stored in English so they search consistently, whatever language he typed in.
- (call) A **Records** list in the Workshop lets him find, edit or delete a record, so one wrong
  Confirm can't keep misleading it. The same screen can add a fix he already knows, without a job.
- (call) A Dashboard nudge such as _"2 finished repairs have no fix noted"_.

### 6.5 Learning from feedback

- New questions retrieve similar confirmed records by meaning, plus model-number similarity (call).
- Fixes confirmed before rank higher. Checks ruled out on similar jobs move down.
- A forum or video fix joins memory only through a confirmed record, with its link kept.
- His taps on an open job change that job's ranking straight away.

### 6.6 Speed (targets, not yet measured)

- **Seen before** appears within about 1 second of **Ask**. It comes from the shop's own database
  and doesn't wait for the model.
- The full answer, with forum and video links, arrives in about 12 seconds (Devam moved this from 10
  on 2026-11-07, because the faster model got repairs wrong; ADR-016 item 4). The web and YouTube
  searches run at the same time.
- The video moment runs only on tap and may take much longer.
- Reading the note shares one model with the customer chat, because no other free model does it well
  enough (ADR-016 item 4 amends this design's first rule against sharing). Groq's free 8K tokens a
  minute on that model is the ceiling: whichever of the two hits it moves to its fallback model, so
  neither stops. The answer is written by its own model, `gemini-3.6-flash`.
- When a free search allowance runs out, it says so and answers from his repairs and general
  knowledge, instead of failing. The writer is the exception for now: when Google refuses it, the
  owner sees an error and asks again (ADR-016).

### 6.7 Measuring it

- **Daily use** (the success measure): one Langfuse trace per question, tagged `workshop`, so Devam
  can count the days used each week. No new screen. These traces are always kept, like customer
  chat turns; only background AI work is sampled at 25%.
- **Accuracy from his taps:** on confirmed jobs, was the cause he marked **Found it** ranked first?
  In the top three? When he didn't tap, the drafting step notes whether the confirmed cause was
  among the suggestions.
- **Memory growth:** confirmed records per completed repair.
- **AI quality gate (ADR-015):** a workshop test set, scored by its own calibrated judge.
  Answers must be specific to the model (an answer that would fit any laptop fails), warn on risky
  steps, contain no invented part numbers, label sources honestly (no _Your repairs_ without a
  matching record), and say "nothing specific" when the tools return little. Tools are mocked, so
  runs are repeatable.
  (call) The first cases are written from public solved forum threads, paraphrased, not copied. Real
  cases from Rahul's confirmed records replace them over time.
- **Retrieval eval** for shop memory, modelled on `src/evals/retrieval/knowledge-retrieval.eval.ts`.

## 7. Order of work (proposed)

The look of the site and the admin is being redone in a separate project (Devam: _"our UI looks AI
or vibe coded"_). So: build and test the AI core first (records, retrieval, search adapters,
answer composition, drafting, evals, endpoints), and build the screens last, in the new look.
Nothing gets built twice.

Optional, any time: a 20–30 minute session where Rahul adds fixes he knows by heart through the
Records list. That fills shop memory before the first real job and gives the test set real cases.

## 8. Left to the builder

- Which models answer, draft records and read photos, within free tiers and separate from the
  customer chat. Measure tokens per answer first.
- Tavily extract or Gemini URL context for reading pages.
- Tables (migration 0011), indexes, and how long open jobs are kept. Extend the existing nightly
  retention job.
- A daily budget per search service, set by environment variable.
- How the answer streams, so that Seen before and the first cause appear early.
- How source agreement maps to the "how sure" meter.
- How web text is screened as untrusted input (for example, Prompt Guard 2 on snippets).
- Admin strings in all three dictionaries (en, hi, mr).
- Checking the iPhone sign-in behaviour for a second home-screen icon.

## 9. Open questions

None blocking. The calls in section 10 are the places to push back.

## 10. Calls made without asking (please check)

1. The customer chat stays out of shop memory in v1.
2. Photos: only through a free model that doesn't train on inputs, deleted when the job closes; no
   photos in v1 if no free model fits.
3. Fuzzy model-number matching in retrieval (a ranking signal, not a keyword rule).
4. Tavily for web search; Gemini grounding rejected because of its terms.
5. The Workshop tab replaces Chats in the bottom bar, and Chats moves under More.
6. Buttons say **Found it / Ruled out**.
7. Replies in the language he writes in; records stored in English.
8. A Records list to edit, delete or add records.
9. Off-topic questions get a short "this is for repairs".
10. First test cases come from public solved threads, paraphrased.
11. This document lives in `docs/03-design/` (the repo's convention), not `docs/superpowers/specs/`.
