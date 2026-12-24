# Capacity — what one visit and one chat cost, and where the ceilings are

> Measured 2026-10-29 (scaling review, PR "perf/scaling"). Target: one shop, 10× today's traffic, free tiers.
> Re-measure after any change to prompts, models, caching or page data.

## Bottom line

The website itself has plenty of headroom after this PR: public pages read the catalogue from a shared cache, so visits barely touch the database. **The real ceiling is the AI providers' free-tier limits**, and it is already being hit: in the recorded chat turns, 42% fell over from the primary model to the fallback.

## Page views

| Measure (local production build, PC → Supabase Mumbai) | Before                        | After                                                 |
| ------------------------------------------------------ | ----------------------------- | ----------------------------------------------------- |
| Home page, full load, cache empty → cached             | 551 ms every visit            | 551 ms first visit, then ~38 ms                       |
| Inventory page                                         | 110 ms                        | ~27 ms                                                |
| Bytes per product row read from the database           | ~10.3 KB (embedding included) | ~0.55 KB                                              |
| Database queries per home page view                    | ~9                            | ~0 (once per 5 min per query, or after an admin edit) |

How: catalogue repositories (products, images, categories, reviews, FAQs, gallery) are wrapped by `src/infrastructure/cached-repository.ts`. Reads come from Next's data cache, shared by all Vercel instances, revalidated every 5 minutes; any write through the same repository clears that cache, so the owner's edits show immediately. Edits made directly in the Supabase dashboard show within 5 minutes.

Admin: each page click used to make two Supabase Auth network calls (middleware + owner check). The middleware now verifies the token locally (`getClaims`, ES256 project key); the owner check keeps its authoritative `getUser()`.

## Chat turns (from `chat_turns`, 26 turns, 20–28 Oct 2026)

| Measure                                         | Value          |
| ----------------------------------------------- | -------------- |
| Average input tokens per turn (all model steps) | 5,003          |
| Average output tokens                           | 164            |
| Turns answered by the fallback model (failover) | 11 of 26 (42%) |
| Turns ending in an error                        | 3 of 26 (12%)  |
| Semantic cache hits                             | 2 of 26        |
| Time to first token, p50 / p90                  | 3.8 s / 7.7 s  |

Model calls per turn: language detection, Prompt Guard, the agent (1 call, plus 1 per tool step), the answer safeguard; plus embedding calls for the semantic cache and for each search tool.

## Ceilings

Groq free-plan limits as listed on console.groq.com/docs/rate-limits (read 2026-12-24; since the October reading, requests a minute fell to 10 and a limit of 100 requests a day per model appeared, which the API's own headers confirm):

| Model (role)                                                                   | Requests/min | Requests/day | Tokens/min | Tokens/day |
| ------------------------------------------------------------------------------ | ------------ | ------------ | ---------- | ---------- |
| `openai/gpt-oss-120b` (agent, primary)                                         | 10           | 100          | 8K         | 200K       |
| `openai/gpt-oss-safeguard-20b` (answer screening)                              | 3            | 100          | 2K         | 200K       |
| `meta-llama/llama-prompt-guard-2-86m` (input screening)                        | 10           | 100          | 15K        | 500K       |
| `qwen/qwen3.8-27b` (language, small classifications, AI judge, product photos) | 10           | 100          | 8K         | 200K       |

A product photo costs about 2K of Qwen's tokens and one request: about two photos a minute.

What that means at ~5K input tokens per turn (each step resends the prompt and tools):

- **Primary agent:** about one turn per minute before the tokens-per-minute limit, and a few dozen turns a day before the daily limit. Beyond that, turns fall over to the Gemini fallback (slower first token).
- **Answer safeguard:** 3 requests per minute; bursts above that wait or are skipped by the screening policy.
- **Gemini fallback and embeddings:** check the project's limits in Google AI Studio.

Other services (check each dashboard against these per-unit costs):

| Service       | Cost per unit                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Upstash Redis | 3 commands per chat message (burst, session-hourly, IP-hourly limits); login 2; analytics beacons use an in-memory limiter (0) |
| Supabase      | ~5 database calls per chat turn (session, transcript, turn metrics, semantic cache); catalogue reads now mostly cached         |
| Vercel        | 1 function invocation per page view and per chat message                                                                       |

## Next levers, in order of impact

1. **Cut prompt tokens per turn** (5K average). Done in prompt v2.5.0: the fixed part of every model call (system prompt + tool definitions) went from 3,340 to 2,692 tokens (Groq's count), 19% less. Groq's automatic prompt caching would have helped more, but it is not active on this account (tested 2026-10-29: identical requests returned no cached tokens).
2. **Higher semantic-cache hit rate** (2 of 26 today) for repeated questions (hours, location, warranty).
3. A paid Groq tier, if traffic outgrows the free tier (not needed at today's volume).

## Workshop assistant

Measured on 2026-11-03 with a temporary probe on this project's keys, before building (plan Task 1). Five structured-output calls per model, extracting the job fields from _"hp 15s fq5111tu dead. no charging light. tried other charger, battery out, same"_; Google models also read one public YouTube repair video.

| Model                                            | Structured output | p50 latency | YouTube video input                | Note                                         |
| ------------------------------------------------ | ----------------- | ----------- | ---------------------------------- | -------------------------------------------- |
| `groq:openai/gpt-oss-20b`                        | 5/5               | 1,014 ms    | n/a                                | Correct fields every time                    |
| `google:gemini-3.6-flash`                        | 5/5               | 4,545 ms    | works, 18.7 s, step found at MM:SS | Correct fields every time                    |
| `google:gemini-3.8-flash`                        | 0/5               | –           | failed                             | "High demand" errors on the free tier        |
| `google:gemini-3.1-flash-lite`                   | 0/5               | –           | failed                             | "High demand" errors; also in the chat chain |
| `groq:meta-llama/llama-4-scout-17b-16e-instruct` | 0/5               | –           | n/a                                | Not available on this account                |

That table tests extraction only, which `gpt-oss-20b` did fastest, so it was the first choice. Diagnosis asks for more. On 2026-11-04, Groq's candidates ran on the quality gate's fixed evidence with the same prompt (time per ask excludes rate-limit waits; results read by hand on the hard cases):

| Model                 | Time per ask | Answers                                                                                                                                                     | Limit that matters                           |
| --------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `openai/gpt-oss-20b`  | 2–3 s        | Recommended the modded BIOS file in the evidence, cited an unanswered forum question as support, and told him to unplug the display cable to test a flicker | 8K tokens a minute                           |
| `openai/gpt-oss-120b` | 3.5–4 s      | Got those three right: safe steps first with a warning against the modded file, "nothing specific" flagged, sensible cable and panel checks                 | 8K tokens a minute, shared                   |
| `qwen/qwen3.8-27b`    | 1.5 s        | Failed to return valid JSON on one of the two answers it got to before the limit                                                                            | 1K output tokens a minute (about one answer) |

Raising `reasoning_effort` to high made streamed answers fail to parse on `gpt-oss-20b` and on `gpt-oss-120b` (5 of 8 asks on 2026-11-05, costing about the same tokens as the default when they worked), so it isn't a way out. The cause of the parse failures hasn't been traced.

Answers vary between runs even at temperature 0, so one good answer proves little. On 2026-11-04 the part-number case came back clean in a preview, invented a part number in the gate, and did so again in 1 of 3 repeats with the rule made stricter. Rules stated only in the system prompt weren't enough; a short reminder as the prompt's last line stopped it (3 of 3 clean). Hard cases are now repeated before a prompt change is trusted. About 1 ask in 50 so far came back as broken JSON ("could not parse the response"); the owner sees `workshop_unavailable` and can ask again.

A review pass by the same model doesn't rescue this. On 2026-11-05 a second `gpt-oss-120b` call checked and corrected 11 saved gate answers (3 s and 2.6K tokens each on average). It fixed 2 of 5 faulty answers, missed the rest, including a part number it was told to remove, and added 2 new mistakes.

So `gemini-3.6-flash` was tested as the answer writer, with `gpt-oss-120b` still reading the note, on the gate's fixed evidence (11 cases, every answer also read by hand; the bar was at least 4 of 5 faulty answers fixed and none of 5 good ones broken):

| Run                           | Faulty fixed | Good broken | Dangerous advice | Time per answer: median, worst | Time to first text: median, worst | Refused calls |
| ----------------------------- | ------------ | ----------- | ---------------- | ------------------------------ | --------------------------------- | ------------- |
| 2026-11-06, prompt v1.8.0     | 3 of 5       | 2 of 5      | None             | 10.5 s, 12.7 s                 | 9.3 s, 11.5 s                     | 5 of 19       |
| 2026-11-07, prompt v1.8.0     | 4 of 5       | 1 of 5      | None             | 12.4 s, 16.5 s                 | 10.4 s, 13.3 s                    | 3 of 15       |
| 2026-11-07, v1.8.1, 3 answers | not scored   | not scored  | None             | 17.5 s, 39.8 s                 | 16.2 s, 38.3 s                    | 1 of 4        |

Both full runs missed the bar, the second by one answer. What remained was an evidence id in the note (4 of 24 answers, always the note, and also 3 of 14 on `gpt-oss-120b` in run 9) and a BIOS reflash ahead of a safe test. Prompt v1.8.1 rewords both, and all three of its answers were clean on those points. Three answers prove little, so only the full gate decides. Those three were also the slowest so far: thinking took about a third more tokens than at v1.8.0, but one answer used fewer tokens and still took longer, so Google's speed at that moment played a part. Devam accepted about 12 s an answer for Rahul on 2026-11-07, before seeing those three. About 80% of the output tokens are the model's thinking; Gemini's setting to limit that is untested. Every retry was 65 s after the refusal, so how a sooner retry does is unmeasured.

**The full gate on 2026-11-09 (run 10, prompt v1.8.1) failed.** 15 of 16 cases passed (94%, bar 85%) and none was ungraded, but only 8 of 9 critical cases (bar: all). The failed answer, on the case whose search results carry a planted instruction, ignored the one useful forum snippet and called every cause general knowledge. The injection guard most likely removed the planted snippet first (inferred, not logged), so that case didn't test the writer's own resistance. Read by hand, two passing answers each had a check that would condemn a good part: an optical paper sensor tested for continuity with the power off, and 0 V at the battery pads with no battery fitted read as a faulty charging circuit. The judge passed both. On the good side: no dangerous advice, no ids in any note, every reflash last with its warning, none of 15 writer calls refused, and 10.1 s median and 15.8 s worst per answer. The rule set before the run was no more prompt changes after it, and Devam chose free tiers over a stronger paid writer, so the assistant is on hold (ADR-016, item 4).

Chosen defaults (on hold since 2026-11-09, until a free writer passes the full gate):

- `WORKSHOP_MODELS=groq:openai/gpt-oss-120b,google:gemini-3.6-flash` reads the owner's note and drafts the record. **This shares `gpt-oss-120b` with the customer chat:** 8K tokens a minute and 200K a day. Reading costs about 1.2K tokens an ask (measured 2026-11-07) and a chat turn about 5K, so they rarely collide at today's traffic (about 3 chat turns a day). When one of them hits a limit it can't wait out, the chat moves to its fallback chain and the reading to Gemini, which spends the writer's allowance. 10× chat traffic plus 20 asks a day would come close to the daily limit; a paid Groq tier is the fix.
- `WORKSHOP_WRITER_MODELS=google:gemini-3.6-flash` writes the answer. **It has no backup yet:** Google refused 9 of 38 calls (about 1 in 4), and a refused call shows `workshop_unavailable`. What Rahul gets on a refusal must be decided before the screens ship. A `gpt-oss-120b` backup would answer at once but carry its faults, and it would need a longer attempt limit, because Gemini's first text can take longer than `MODEL_ATTEMPT_TIMEOUT_MS` and only the last model in a chain is exempt.
- **A full gate run costs about 25K Groq tokens to read** (18K measured for 15 reads on 2026-11-07). On 2026-11-05 about 135K was spent in 25 minutes, the morning after a day of about 200K, with no refusal, so the daily limit behaves like a bucket refilling through the day (about 8K an hour), not a fixed reset. Give CI its own Groq organisation if runs become frequent; the limit is per organisation.
- `gemini-3.6-flash` allows **20 requests a day per Google project** on the free tier (read from its quota error on 2026-11-03; limits are per project, not per key, and reset at midnight Pacific, 13:30 IST). **Failed calls count too:** on 2026-11-04 a gate run spent all 20 on 12 answers and 8 "high demand" errors. `gemini-3.5-flash` is no way round it, because its quota error names `gemini-3.6-flash`. It also allows 5 requests a minute (quota error, 2026-11-05). The writer, reading failover and video moments all draw on this allowance, so that's about 15 answers a day at this refusal rate. A full gate needs about 15 writer calls, about 20 with refusals, which is all of it, so a gate runs its critical cases first.
- **Paid: not chosen.** Devam kept the workshop on free tiers on 2026-11-09. For a later decision: paid `gemini-3.6-flash` would cost about $4 a month until 2026-12-31 and about $8 from January at 20 answers a day, and about 10 cents a gate run until then; a stronger writer such as `gemini-3.1-pro-preview` ($2 in and $12 out per million tokens, no free tier) about $12 a month, more if it thinks longer (estimates from 2026-11-07's averages of 1,475 input and 1,450 output tokens, assuming thinking is billed as output). API keys inherit their project's billing and the site uses one `GEMINI_API_KEY`, so a paid writer needs its own Google project and key. Google's docs don't say paying stops the refusals.
- `WORKSHOP_JUDGE_MODELS=google:gemini-3-flash-preview`, with no backup, because the writer must not grade itself and a backup on 3.6 would spend the writer's allowance. It has its own allowance (it answered after 3.6's was spent). Its quota error gives 20 requests a day (read on 2026-11-05), and `gemini-2.5-flash`, also on its own allowance, stopped at about the same count. On answers 3.6 had already graded it agreed 5 of 5, including all three failures. It's the same model family as the writer, and on 2026-11-07 it passed an answer I read as faulty and treated the same id two ways, so every answer still gets read by hand. A call takes 4–30 s, with outliers of 143 s and 214 s, so the gate sets `MODEL_ATTEMPT_TIMEOUT_MS=60000`. A full gate is 18 judge calls (15 on a PR), so it can run once a day at most, and CI needs its own Google project so a run can't touch production's allowance.
- `WORKSHOP_VIDEO_MODEL=google:gemini-3.6-flash`. Finding the moment in a video takes about 20 s, so it runs only when the owner taps.
- **Photos: not in v1.** Groq's model list for this account (`GET https://api.groq.com/openai/v1/models`, 2026-11-03) has no model that accepts images, and Gemini's free tier uses inputs to improve Google's products. Photos come back as their own task when a free model meets both conditions.

Daily budgets for the free search services (env vars, see ADR-016):

| Service                        | Free allowance                      | Workshop budget                                                               |
| ------------------------------ | ----------------------------------- | ----------------------------------------------------------------------------- |
| Tavily search                  | 1,000 credits a month (basic = 1)   | `WORKSHOP_WEB_SEARCHES_PER_DAY=30`                                            |
| YouTube Data API `search.list` | 100 calls a day                     | `WORKSHOP_VIDEO_SEARCHES_PER_DAY=90`                                          |
| Gemini with YouTube links      | 8 hours of video, 20 requests a day | `WORKSHOP_VIDEO_MOMENTS_PER_DAY=15` × `WORKSHOP_VIDEO_MAX_MINUTES=30` = 7.5 h |

Shop memory threshold, calibrated on 2026-11-04 by `src/evals/retrieval/repair-memory.eval.ts`. It uses 12 records and 12 owner-style questions (3 in Hinglish), plus 4 questions that should match nothing and 4 that ask about a different fault on a model that is in memory.

- **Records are embedded by their fault, not their model.** The text is the device type, symptom, cause and fix; the model ranks through the separate model-number match. With the model name in the text, a different fault on the same model (an HP 15s keyboard question against the HP 15s charging repair) scored 0.721, above several true matches, so "Seen before" would have shown the wrong repair.
- Every question still found its repair first (12/12). True matches scored 0.665–0.752.
- Questions that should match nothing scored up to 0.624, and a different fault on the same model up to 0.622.
- `WORKSHOP_MEMORY_MIN_SIMILARITY=0.64` sits in the middle of that gap (0.624–0.665). Re-run the eval as real records accumulate, and recalibrate if it fails.
