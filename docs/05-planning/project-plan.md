# Project Plan — InfoTech-Next

> **Version:** 1.0
> Granular phase-based plan. Each phase has clear entry/exit criteria and owner-visible deliverables.

---

## Phase Summary

| #   | Phase                        | Duration          | Exit Criteria                                                      |
| --- | ---------------------------- | ----------------- | ------------------------------------------------------------------ |
| 0   | Discovery & Documentation    | 3–5 days          | Charter, BRD, FRD, NFR, HLD, LLD, ADRs, this plan — all signed off |
| 1   | Foundation & Infrastructure  | Week 1            | Repos, providers, schemas, ports — wireable but empty              |
| 2   | Core Backend (DB + adapters) | Week 2            | All adapters working; can perform CRUD via tests                   |
| 3   | Admin Dashboard              | Week 3            | Owner can do full inventory management on phone                    |
| 4   | Public Site Shell            | Week 3 (parallel) | Static pages + inventory page live                                 |
| 5   | RAG & Knowledge Base         | Week 4            | 20+ docs ingested; vector retrieval working                        |
| 6   | Agent & Chatbot              | Week 4–5          | All four intents end-to-end                                        |
| 7   | Polish & Multilingual        | Week 5            | Hindi, gallery, reviews, WhatsApp, mobile polish                   |
| 8   | Testing & Handover           | Week 6            | Eval suite, owner trained, live on production URL                  |

---

## Phase 0 — Discovery & Documentation (CURRENT)

**Entry:** project idea finalized
**Exit:** every document in `docs/` exists and is reviewed

### Deliverables

- [x] Project Charter
- [x] Business Requirements Document
- [x] Functional Requirements Document
- [x] Non-Functional Requirements
- [x] High-Level Design
- [x] Provider Abstraction Plan
- [x] Data Model
- [x] ADRs 001–010
- [x] Tech Stack
- [x] Project Plan (this file)
- [ ] Risk Register
- [ ] Acceptance Criteria
- [ ] Low-Level Design (defer to start of Phase 1)
- [ ] Knowledge base initial content (10 seed docs)

---

## Phase 1 — Foundation & Infrastructure (Week 1)

**Entry:** Phase 0 done
**Exit:** project skeleton runs locally; CI passes; deployment pipeline live

### Tasks

1. Init Next.js 14 project with TypeScript, Tailwind, shadcn/ui
2. Set up directory structure per HLD: `core/`, `ports/`, `adapters/`, `infrastructure/`, `app/`, `components/`
3. Configure ESLint, Prettier, husky pre-commit
4. Set up GitHub repo with branch protection
5. Configure Vercel for auto-deploy on `main`
6. Create Supabase project (Mumbai region); record env vars
7. Get API keys: Gemini, Groq, Resend
8. Author all port interfaces in `src/ports/` (compile-only, no implementations yet)
9. Author the container/factory in `src/infrastructure/`
10. Set up Vitest with one passing test
11. Write the README — env vars, local setup, deploy

### Verification

- `pnpm dev` shows a hello-world page locally
- `git push` triggers Vercel deployment
- `pnpm test` passes (empty test suite is fine)

---

## Phase 2 — Core Backend (Week 2)

**Entry:** Phase 1 exit
**Exit:** all adapters implemented; integration tests pass for each port

### Tasks

1. Write SQL migration: all tables, types, enums, indexes, RLS policies, RPC functions (`search_products`, `search_knowledge`)
2. Apply migration to Supabase
3. Implement `SupabaseRepositoryAdapter` (per-table sub-repos: products, leads, tickets, conversations, knowledge, reviews, gallery, categories)
4. Implement `SupabaseVectorAdapter` (calls the RPC functions)
5. Implement `SupabaseAuthAdapter`
6. Implement `SupabaseStorageAdapter`
7. Implement `ResendEmailAdapter` + a `ConsoleEmailAdapter` for dev
8. Implement `GeminiLlmAdapter` + `GeminiEmbeddingAdapter`
9. Implement `GroqLlmAdapter` (fallback)
10. Wire the container; provider selection driven by env
11. Integration tests for each adapter (real provider in test env)
12. Add a `/api/health` endpoint that pings each provider

### Verification

- Switching `LLM_PROVIDER=gemini` to `LLM_PROVIDER=groq` and back produces a working response from `/api/health`
- Inserting and querying products via repo works end-to-end
- An embedding is generated and stored for a test product

---

## Phase 3 — Admin Dashboard (Week 3)

**Entry:** Phase 2 exit
**Exit:** owner can do full inventory management on a phone

### Tasks

1. Auth flow: login page, session check middleware, redirect on protected routes
2. `/admin` shell with bottom-nav (mobile) / sidebar (desktop): Products, Inbox, Gallery, Reviews, Settings
3. Products page: list view with search/filter, add new, edit, delete (soft), toggle featured, bulk in-stock toggle
4. Add product form: image upload (with client-side compression), specs as dynamic key-value, category picker
5. Auto-embedding on save (write through `IEmbeddingProvider` and `IVectorStore`)
6. Inbox page: tabs for Leads + Tickets; cards with status, urgency, age; tap-to-call; status updates; notes
7. Gallery management: before/after upload with preview; publish toggle
8. Reviews management: add, approve, feature
9. Settings: shop info (read-only or editable as decided)

### Verification (with owner)

- Owner can add a product in < 60 seconds on his phone
- Owner can mark a product out of stock in < 5 seconds
- New leads appear within seconds of bot creating them
- Owner can dismiss / resolve / call from inbox without confusion

---

## Phase 4 — Public Site Shell (Week 3, parallel with Phase 3)

**Entry:** Phase 2 exit
**Exit:** public pages live with real (admin-entered) content

### Tasks

1. Layout: header, footer, persistent WhatsApp button, persistent chat button (still mocked)
2. Home page: hero, services, featured products grid, reviews carousel, owner section, location/hours
3. Inventory page: filter sidebar (category, brand), search, product cards, empty state
4. Product detail page (modal or route): full specs, all images, price range, "contact for this" CTA
5. About page: shop story, owner intro
6. Contact page: phone, WhatsApp, email, Google Maps embed, hours, FAQ
7. Gallery page: published before/after items, before/after slider
8. SEO basics: meta tags, OpenGraph, JSON-LD LocalBusiness schema
9. Lighthouse audit: target ≥ 90 mobile

### Verification

- All pages render correctly at 320px width
- LCP ≤ 3s on simulated 4G
- Inventory filter and search work correctly

---

## Phase 5 — RAG & Knowledge Base (Week 4)

**Entry:** Phase 2 exit (vector adapter working)
**Exit:** bot can retrieve relevant chunks for test queries

### Tasks

1. Author 20+ markdown knowledge docs in `knowledge-base/en/` (and key 10 in `knowledge-base/hi/`):
   - Warranty policy
   - Payment methods accepted
   - Return / exchange policy
   - Repair turnaround times
   - Buying guide: laptop for students
   - Buying guide: laptop for gaming
   - Buying guide: PC for office
   - Buying guide: home printer
   - Buying guide: CCTV for home
   - CCTV camera type explainer (2MP/4MP/8MP, IP vs analog)
   - NVR vs DVR explained
   - Common laptop problems and rough costs
   - Common printer problems and rough costs
   - Common desktop problems and rough costs
   - CCTV installation process
   - Service area in Kalyan
   - Shop hours and contact
   - About the owner / shop story
   - Specs explainer: RAM, SSD vs HDD
   - Specs explainer: CPU and GPU basics
2. Build ingestion script: parse frontmatter, chunk (500 tokens, 50 char overlap), embed via Gemini, store in `knowledge_chunks`
3. Make ingestion idempotent (re-running replaces old chunks for the same source file)
4. Build retrieval helper: embed query, search, return top-K
5. Eval: for 20 sample questions, manually verify top-3 retrieved chunks are relevant

### Verification

- Asking "do you accept UPI?" retrieves the payment policy chunk
- Asking "मेरा laptop चालू नहीं हो रहा" (Hindi) retrieves Hindi or relevant English chunk

---

## Phase 6 — Agent & Chatbot (Week 4–5)

**Entry:** Phases 2 and 5 done
**Exit:** all four intents (buy, repair, install, info) work end-to-end

### Tasks

1. Author system prompt v1 (covers persona, language detection, tool usage rules, hallucination guards)
2. Implement `AgentOrchestrator` in `core/agent/`:
   - Language detection
   - Conversation load/save
   - LLM call → tool dispatch → LLM call loop (max 4 hops)
   - Fallback to secondary LLM on error
3. Implement tool handlers:
   - `search_inventory` → InventoryService → vector + filters
   - `query_knowledge` → KnowledgeService
   - `create_lead` → LeadService → email notify
   - `create_ticket` → TicketService → email notify
4. Implement `/api/chat` endpoint (Edge runtime for streaming)
5. Build the chat widget UI:
   - Floating button bottom-right
   - Expandable panel with message list, input, send
   - Streaming token rendering
   - Loading states, error states
   - Language switch toggle
6. Wire widget to `/api/chat`; persist `sessionId` in localStorage
7. Test conversations for each intent with realistic phrasing
8. Test rate-limit / error fallback to Groq

### Verification

- Five live test conversations for each intent succeed end-to-end (lead/ticket appears in admin)
- A Hindi conversation produces a Hindi reply
- Killing the Gemini key forces Groq fallback transparently
- The bot refuses to give exact prices
- The bot refuses to suggest specific Amazon products
- The bot declines phone repair gracefully

---

## Phase 7 — Polish & Multilingual (Week 5)

**Entry:** Phase 6 working in English
**Exit:** v1 feature-complete

### Tasks

1. Hindi UI strings for all public + admin pages
2. WhatsApp click-to-chat button with prefilled context-aware messages
3. Repair gallery rendering polish: before/after slider component
4. Reviews display polish on homepage
5. FAQ accordion on contact page
6. Loading skeletons, empty states, error boundaries
7. 404 and 500 pages
8. Privacy policy page (static)
9. Mobile polish: thumb-reach for primary actions, no horizontal scroll
10. Lighthouse pass: address remaining issues
11. Accessibility audit: alt text, aria-labels, keyboard nav

### Verification

- Full site usable on a 5-inch Android phone with one hand
- Hindi conversations and Hindi UI both feel natural
- No console errors in production

---

## Phase 8 — Testing & Handover (Week 6)

**Entry:** Phase 7 exit
**Exit:** project deployed, owner trained, eval suite passes

### Tasks

1. Eval suite: ~30 scripted conversations covering edge cases (multi-language, ambiguous intent, hostile users, abuse, prompt injection attempts)
2. Manual acceptance test against the checklist in `acceptance-criteria.md`
3. Custom domain setup, HTTPS verification
4. Final security review: secrets not exposed, rate limits in place, RLS verified
5. Owner training session (in person or video call): how to use admin, how to read leads, what to do when X happens
6. Hand-over doc: how to update knowledge base, how to deploy, how to check health
7. Bookmark admin URL on owner's phone home screen
8. Set up uptime monitoring (cron-job.org pinging /api/health)

### Verification

- Owner can complete 5 sample tasks (add product, view lead, mark resolved, edit photo, update price range) unaided
- Lighthouse mobile ≥ 90 on all public pages
- All acceptance criteria checked off

---

## Critical Path

```
Phase 0 → Phase 1 → Phase 2 → (Phase 3 ∥ Phase 4) → Phase 5 → Phase 6 → Phase 7 → Phase 8
```

Phase 3 and Phase 4 run in parallel after Phase 2.

---

## Capacity Planning

Assuming ~15 hours/week of focused effort:

| Phase     | Hours      | Calendar Days (15h/wk) |
| --------- | ---------- | ---------------------- |
| 0         | 12         | 5                      |
| 1         | 12         | 5                      |
| 2         | 18         | 8                      |
| 3         | 20         | 9                      |
| 4         | 12         | 5 (parallel)           |
| 5         | 14         | 6                      |
| 6         | 25         | 11                     |
| 7         | 14         | 6                      |
| 8         | 10         | 4                      |
| **Total** | **~125 h** | **~6 weeks**           |

---

## Definition of Done — Per Phase

A phase is complete only when:

1. All listed tasks check off
2. Code is reviewed (self-review with checklist)
3. Tests for new code pass
4. The Verification list in the phase has been demonstrated
5. The corresponding section of `acceptance-criteria.md` is satisfied
