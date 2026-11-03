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

Groq limits as listed on console.groq.com/docs/rate-limits (read 2026-10-29; the page labels them the plan's base limits — check the organisation's own limits page in the Groq console):

| Model (role)                                            | Requests/min | Tokens/min | Tokens/day |
| ------------------------------------------------------- | ------------ | ---------- | ---------- |
| `openai/gpt-oss-120b` (agent, primary)                  | 30           | 8K         | 200K       |
| `openai/gpt-oss-safeguard-20b` (answer screening)       | 3            | 2K         | 200K       |
| `meta-llama/llama-prompt-guard-2-86m` (input screening) | 30           | 15K        | 500K       |
| `qwen/qwen3.8-27b` (language and small classifications) | 30           | 8K         | 200K       |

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

Chosen defaults (none of them is in the customer chat's chain, so the two never share a model allowance):

- `WORKSHOP_MODELS=groq:openai/gpt-oss-20b,google:gemini-3.6-flash` (fastest first).
- `WORKSHOP_VIDEO_MODEL=google:gemini-3.6-flash`. Finding the moment in a video takes about 20 s, so it runs only when the owner taps.
- **Photos: not in v1.** Groq's model list for this account (`GET https://api.groq.com/openai/v1/models`, 2026-11-03) has no model that accepts images, and Gemini's free tier uses inputs to improve Google's products. Photos come back as their own task when a free model meets both conditions.

Daily budgets for the free search services (env vars, see ADR-016):

| Service                        | Free allowance                    | Workshop budget                                                               |
| ------------------------------ | --------------------------------- | ----------------------------------------------------------------------------- |
| Tavily search                  | 1,000 credits a month (basic = 1) | `WORKSHOP_WEB_SEARCHES_PER_DAY=30`                                            |
| YouTube Data API `search.list` | 100 calls a day                   | `WORKSHOP_VIDEO_SEARCHES_PER_DAY=90`                                          |
| Gemini with YouTube links      | 8 hours of video a day            | `WORKSHOP_VIDEO_MOMENTS_PER_DAY=15` × `WORKSHOP_VIDEO_MAX_MINUTES=30` = 7.5 h |

Shop memory threshold, calibrated on 2026-11-04 by `src/evals/retrieval/repair-memory.eval.ts`. It uses 12 records and 12 owner-style questions (3 in Hinglish), plus 4 questions that should match nothing and 4 that ask about a different fault on a model that is in memory.

- **Records are embedded by their fault, not their model.** The text is the device type, symptom, cause and fix; the model ranks through the separate model-number match. With the model name in the text, a different fault on the same model (an HP 15s keyboard question against the HP 15s charging repair) scored 0.721, above several true matches, so "Seen before" would have shown the wrong repair.
- Every question still found its repair first (12/12). True matches scored 0.665–0.752.
- Questions that should match nothing scored up to 0.624, and a different fault on the same model up to 0.622.
- `WORKSHOP_MEMORY_MIN_SIMILARITY=0.64` sits in the middle of that gap (0.624–0.665). Re-run the eval as real records accumulate, and recalibrate if it fails.
