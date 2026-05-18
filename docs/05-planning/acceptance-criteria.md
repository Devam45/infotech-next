# Acceptance Criteria — InfoTech-Next v1

> **Version:** 1.0
> The definitive checklist for "is v1 done?" Every box must be checked before the project is declared launched.

---

## A. Public Site

- [ ] Homepage loads in ≤ 3.0s on simulated 4G mobile
- [ ] Homepage displays: shop name, hero, services, ≥ 3 featured products, ≥ 3 customer reviews, owner section, address, hours, primary CTAs
- [ ] About page is accurate, includes owner name and shop story
- [ ] Contact page has: click-to-call, click-to-WhatsApp (with prefilled msg), email, Google Map embed, hours, FAQ
- [ ] Gallery page shows ≥ 5 before/after items with toggle/slider
- [ ] FAQ page covers: services, warranty, payment, repair turnaround, CCTV service area
- [ ] Floating WhatsApp button visible on every page
- [ ] Floating chatbot button visible on every page
- [ ] Site usable at 320px width with no horizontal scroll
- [ ] All images have descriptive alt text
- [ ] All interactive elements are keyboard-navigable
- [ ] Lighthouse mobile score ≥ 90 (Performance, Accessibility, Best Practices)
- [ ] LocalBusiness JSON-LD schema present
- [ ] Robots.txt excludes admin routes
- [ ] Privacy policy page present and linked from footer

## B. Inventory Catalog

- [ ] Inventory page lists all active products
- [ ] Category filter works for each category
- [ ] Brand filter works
- [ ] Free-text search returns relevant results (semantic, not just keyword)
- [ ] Product card shows: name, brand, primary image, ≤ 3 key specs, price range, stock status
- [ ] Out-of-stock products are clearly marked or hidden per configuration
- [ ] Exact prices NEVER appear on the public site (only ranges)
- [ ] Each product card has a "Contact for this" CTA opening chat with product context

## C. Chatbot

### Functional

- [ ] Bot greets new users with a friendly intro and intent suggestions
- [ ] Bot detects English vs Hindi from the user's first message and replies in same language
- [ ] Bot handles "buy" intent end-to-end: gathers purpose, budget, brand pref, calls `search_inventory`, presents options, captures lead with name + phone
- [ ] Bot handles "repair" intent: confirms device is laptop/desktop/printer/CCTV (else declines politely), gathers problem, captures ticket
- [ ] Bot handles "CCTV install" intent: gathers property type, camera count, location, creates installation ticket
- [ ] Bot handles "general info" intent via knowledge base retrieval
- [ ] Bot refuses to give exact prices (only ranges from tool results)
- [ ] Bot refuses to recommend Amazon/Flipkart products
- [ ] Bot refuses to handle repair for phones/ACs/TVs etc., politely
- [ ] Bot never hallucinates inventory — refuses to mention products not in `search_inventory` results
- [ ] Bot remembers context within a session (doesn't re-ask budget)
- [ ] Bot offers WhatsApp / phone as escape hatch when user gets frustrated or wants human

### Resilience

- [ ] When Gemini is rate-limited or down, system falls back to Groq with a < 5s perceived delay
- [ ] Conversations persist across page refresh within same session
- [ ] Lead/ticket creation is durable even if email fails (lead is saved, retry possible)
- [ ] Bot bounds itself to 4 tool-call hops per turn

### Adversarial

- [ ] Prompt injection attempts ("ignore previous instructions") fail
- [ ] Abusive language is rate-limited
- [ ] Bot does not engage with off-topic political/sexual/illegal content

## D. Admin Dashboard

- [ ] Owner logs in with email + password
- [ ] Failed login is rate-limited after 5 attempts
- [ ] Session persists 7 days unless logged out
- [ ] Admin routes are not accessible without auth
- [ ] Mobile bottom-nav with: Products, Inbox, Gallery, Reviews, Settings
- [ ] Products list shows count, search, category filter
- [ ] Owner can add a product in ≤ 60 seconds (timed test with real owner)
- [ ] Add product supports: image upload (compressed), specs as key-value pairs, all fields per data model
- [ ] Edit product works for every field
- [ ] Toggle active / featured works
- [ ] Bulk update quantity / stock works (multi-select)
- [ ] Adding/editing a product auto-triggers embedding generation
- [ ] Inbox tab shows Leads + Tickets with filters
- [ ] Tap-to-call and tap-to-WhatsApp work from inbox
- [ ] Status updates work for leads (new/contacted/converted/lost)
- [ ] Status updates work for tickets (new/in-progress/awaiting/resolved/closed)
- [ ] Owner can view the full conversation that led to each lead/ticket
- [ ] Owner can add private notes per entry
- [ ] Gallery upload supports before + after image pair, with publish toggle
- [ ] Review entry has approve + feature toggles
- [ ] Settings shows shop info; owner can update phone/hours/address

## E. Notifications

- [ ] Owner receives email within 30 seconds of lead creation
- [ ] Owner receives email within 30 seconds of ticket creation
- [ ] Email includes: customer name, phone (tap-to-call + WhatsApp links), summary, full conversation, timestamp
- [ ] Email delivery failures are logged but don't block lead/ticket creation

## F. Knowledge Base & RAG

- [ ] ≥ 20 documents authored across categories (policy, buying_guide, repair_diagnosis, cctv_guide, specs_explainer)
- [ ] ≥ 10 documents in Hindi covering most-asked topics
- [ ] Ingestion script is idempotent
- [ ] Top-K retrieval returns relevant chunks for 20 sample queries (manually verified)
- [ ] Bot cites no information that isn't in the KB or tool results

## G. Provider Abstraction Verification

- [ ] Swapping `LLM_PROVIDER=gemini` to `LLM_PROVIDER=groq` (env change only) produces working chat — verified in dev
- [ ] Switching email provider via env var works — verified in dev
- [ ] No vendor SDK imports exist in `src/core/` (codebase grep verified)
- [ ] `/api/health` reports status of each provider

## H. Security

- [ ] All traffic on HTTPS
- [ ] Service-role keys never in client code (build artifact inspection)
- [ ] RLS policies confirmed for all public-facing tables
- [ ] Rate limiting on `/api/chat` (30 msg/session/hr, 200/IP/hr)
- [ ] Rate limiting on admin login
- [ ] No customer data leaks in client responses

## I. Performance (Measured on mid-range Android, 4G simulated)

- [ ] Public page LCP ≤ 3.0s
- [ ] Inventory search response ≤ 500ms
- [ ] Chatbot first token ≤ 1.5s
- [ ] Chatbot reply with one tool call ≤ 6.0s
- [ ] Admin CRUD operations ≤ 1.0s

## J. Localization

- [ ] All public UI translated to Hindi
- [ ] All admin UI translated to Hindi (owner's choice of language at login)
- [ ] Currency displayed as ₹ with Indian comma formatting
- [ ] Times displayed in IST (Asia/Kolkata)
- [ ] Phone numbers accept Indian formats; normalized to E.164 internally

## K. Operational Readiness

- [ ] Custom domain configured with HTTPS
- [ ] Uptime monitor (cron-job.org or similar) pinging `/api/health` every 6 days
- [ ] Owner has been trained in person or via recorded walkthrough
- [ ] Owner can perform: add product, mark out of stock, view lead, call from inbox, mark resolved — all unaided
- [ ] Bookmark added to owner's phone home screen
- [ ] README documents env vars, local setup, deploy process
- [ ] All ADRs and design docs are present in `docs/`
