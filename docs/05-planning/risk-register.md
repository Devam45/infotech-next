# Risk Register — InfoTech-Next

> **Version:** 1.0
> A live register of risks, their likelihood, impact, and mitigation. Update as the project progresses.

**Scoring:** L (low), M (medium), H (high). Priority = Likelihood × Impact.

---

## Technical Risks

| ID    | Risk                                                        | L   | I   | Mitigation                                                                               | Owner |
| ----- | ----------------------------------------------------------- | --- | --- | ---------------------------------------------------------------------------------------- | ----- |
| TR-1  | LLM hallucinates inventory items or prices                  | M   | H   | Strict system prompt; "only mention tool results" rule; eval suite tests this explicitly | Eng   |
| TR-2  | Free tier limits exceeded mid-month                         | L   | M   | Monitor usage; fallback provider configured; can upgrade to paid for ~₹2k/mo             | Eng   |
| TR-3  | Supabase pauses free DB after 7d inactivity                 | M   | M   | Cron-job.org pings `/api/health` every 6 days (free)                                     | Eng   |
| TR-4  | Vendor (Gemini/Supabase/Vercel) changes free tier terms     | M   | H   | Provider abstraction (ADR-001) — migration is local                                      | Eng   |
| TR-5  | Hindi quality from LLM is below par on shop-specific topics | M   | M   | Curated Hindi KB; user can switch to English; manual transcript review week 5            | Eng   |
| TR-6  | Embedding dimension mismatch corrupts vector search         | L   | H   | Schema check at startup against provider's `dimensions` property                         | Eng   |
| TR-7  | Prompt injection: user manipulates bot to ignore rules      | M   | M   | Strict system prompt; rate limiting; abuse filter; logging of all tool calls             | Eng   |
| TR-8  | Streaming responses exceed Vercel function timeout          | L   | M   | Use Edge runtime (longer streaming budget); bound tool hops to 4                         | Eng   |
| TR-9  | Image uploads exceed Storage free tier (1 GB)               | L   | L   | Server-side compression to ≤500KB per image                                              | Eng   |
| TR-10 | Concurrent writes to the same conversation cause loss       | L   | L   | Last-write-wins acceptable for v1; document for v2 enhancement                           | Eng   |

---

## Business / Adoption Risks

| ID   | Risk                                                    | L   | I   | Mitigation                                                                                                          | Owner |
| ---- | ------------------------------------------------------- | --- | --- | ------------------------------------------------------------------------------------------------------------------- | ----- |
| BR-1 | Owner doesn't adopt admin dashboard                     | H   | H   | Ruthless simplification; in-person training; bookmarked icon on phone home screen; weekly check-ins for first month | You   |
| BR-2 | Customers find chat awkward / don't engage              | M   | M   | Skeleton suggestions on chat open ("Looking for a laptop?", "Need repair?"); WhatsApp escape hatch                  | You   |
| BR-3 | Site fails to rank in local search                      | M   | M   | LocalBusiness JSON-LD; Google Business Profile setup outside project; sitemap submission                            | You   |
| BR-4 | Bot generates lead but owner doesn't follow up promptly | M   | H   | Email + future WhatsApp notification; lead aging visible in inbox; manual training                                  | You   |
| BR-5 | Customer privacy concern over chat data collection      | L   | M   | Clear privacy policy; data minimization; only collect on consent                                                    | You   |

---

## Schedule Risks

| ID   | Risk                                      | L   | I   | Mitigation                                                                                               | Owner |
| ---- | ----------------------------------------- | --- | --- | -------------------------------------------------------------------------------------------------------- | ----- |
| SR-1 | Phase 6 (agent) takes longer than 11 days | H   | M   | This is the riskiest phase; if it slips, defer Marathi to v1.5 (already planned) and trim gallery polish | Eng   |
| SR-2 | Knowledge base authoring blocks Phase 5   | M   | M   | Author 10 essential docs first; add the rest after launch                                                | You   |
| SR-3 | Owner unavailable for training            | L   | M   | Record screen-recorded walkthrough as backup                                                             | You   |

---

## Quality Risks

| ID   | Risk                                         | L   | I   | Mitigation                                                                  |
| ---- | -------------------------------------------- | --- | --- | --------------------------------------------------------------------------- |
| QR-1 | Critical bugs slip to production             | M   | H   | Pre-launch acceptance test against full checklist; eval suite for the agent |
| QR-2 | Performance degrades as inventory grows      | L   | M   | HNSW indexes pre-built; load tests in Phase 8                               |
| QR-3 | Mobile UI breaks on smaller phones (≤ 360px) | M   | M   | Test at 320px width in dev tools; physical device testing in Phase 7        |

---

## Out-of-Project Risks (Awareness Only)

These are not the project's job to fix, but worth flagging:

- **Power/internet outages** at the shop affecting owner's ability to update inventory
- **Customer education** — getting the local audience to know the website exists (this is a marketing concern, outside engineering)
- **Compliance** — if the shop later wants to accept online payments, GST + DLT registration is on the owner, not the engineer

---

## Review Cadence

- Review this register at the end of each Phase
- Add new risks as they emerge
- Close risks (move to "Closed Risks" section below) when no longer relevant

## Closed Risks

(none yet)
