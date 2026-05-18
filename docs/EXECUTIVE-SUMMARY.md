# Project InfoTech-Next — Executive Summary

> **Type:** Full-stack web application with agentic AI assistant
> **Domain:** Local retail digitalization (computer / IT shop)
> **Stage:** Planning complete, build ready to start
> **Codename:** InfoTech-Next
> **Product brand:** Infotech Prime

---

## 1. Project Name

**InfoTech-Next** — Hindi for "companion." The bot is the shop's digital companion to every customer.
The public product retains the shop's existing brand: **Infotech Prime**.

---

## 2. Problem Statement

Small computer retail and repair shops in tier-2 Indian cities face a structural challenge: customers research online before buying, and shops without a digital presence are invisible at the research stage. Existing options are inadequate:

- **E-commerce platforms** displace the local shop entirely from the value chain
- **Static websites** can't answer questions, take inquiries, or showcase live inventory
- **WhatsApp-only presence** doesn't help with discovery and depends on the owner's bandwidth

Local shops have real competitive advantages — repair expertise, on-site CCTV installation, negotiable pricing, personal service, immediate availability — that are invisible online today.

---

## 3. Our Approach

A modern, mobile-first website paired with an agentic AI assistant that mirrors the in-shop experience:

1. **Discovery surface:** Public site with services, owner identity, live inventory, repair gallery, and reviews — establishing trust before first contact.
2. **Intelligent intake:** An AI assistant (English + Hindi) that understands customer intent — buy, repair, install, inquire — gathers requirements naturally, queries inventory or knowledge base, and routes qualified leads to the owner with full context.
3. **Human-in-the-loop:** No transactions close online. Every lead converts to a personal owner conversation, preserving the shop's relationship advantage.
4. **Non-technical owner workbench:** Mobile-first dashboard for the owner to manage inventory, view leads/tickets, and moderate content — usable in seconds.

Architecturally, the system is built on **hexagonal architecture** with **provider abstraction**: every external service (LLM, database, email, storage, hosting) is behind a TypeScript interface, swappable by changing one environment variable.

---

## 4. Final Approach (Architecture in One Picture)

```
   PUBLIC SITE   +   ADMIN DASHBOARD   +   AGENTIC CHATBOT
                          │
                          ▼
        ┌──────────────────────────────────────┐
        │   CORE DOMAIN (vendor-agnostic)      │
        │   Agent · Lead · Ticket · Inventory  │
        └──────────────────────────────────────┘
                          │
        ┌──────────────────────────────────────┐
        │   PORTS (TypeScript interfaces)      │
        │   ILlm · IRepo · IVector · IEmail …  │
        └──────────────────────────────────────┘
                          │
        ┌──────────────────────────────────────┐
        │   ADAPTERS (swappable per env)       │
        │   Gemini · Groq · Supabase · Resend  │
        └──────────────────────────────────────┘
```

---

## 5. Final Tech Stack

| Concern        | v1 Choice                            | Why                                                 | Swappable To                        |
| -------------- | ------------------------------------ | --------------------------------------------------- | ----------------------------------- |
| App Framework  | **Next.js 14**                       | Monolith, end-to-end TS, edge runtime for streaming | Astro, Remix, plain React + Express |
| Language       | **TypeScript 5**                     | Type safety end-to-end                              | —                                   |
| UI             | **React 18 + Tailwind + shadcn/ui**  | Mobile-first, copy-paste components                 | Any React-compatible kit            |
| LLM (primary)  | **Gemini 2.0 Flash**                 | Free, function calling, multilingual                | Groq, Anthropic, OpenAI, Ollama     |
| LLM (fallback) | **Groq (Llama 3.3 70B)**             | Free, fast, automatic failover                      | Any ILlmProvider impl               |
| Embeddings     | **Gemini text-embedding-004** (768d) | Free, multilingual                                  | OpenAI, Cohere, local               |
| Database       | **Supabase Postgres**                | Free 500MB, RLS, India region                       | Neon, self-hosted PG                |
| Vector Store   | **Supabase pgvector**                | Same DB, HNSW indexes                               | Qdrant, Pinecone, Chroma            |
| Auth           | **Supabase Auth**                    | Built-in, free                                      | Clerk, Auth0, custom                |
| Storage        | **Supabase Storage**                 | 1 GB free, simple API                               | Cloudflare R2, S3                   |
| Email          | **Resend**                           | 3000/mo free, great DX                              | Brevo, SES, Mailgun                 |
| Hosting        | **Vercel**                           | Free Next.js tier                                   | Cloudflare Pages, Railway           |
| Maps           | **Google Maps embed**                | Free (no API key for embed)                         | OpenStreetMap, Mapbox               |

**Total monthly cost at v1 scale: ₹0.**

---

## 6. Key Features

### Customer-facing

- Mobile-first responsive website
- Live, searchable inventory (vector + filter)
- Agentic AI chatbot — English + Hindi
- Four intents: buy, repair, CCTV install, general info
- WhatsApp click-to-chat on every page
- Before/after repair gallery
- Customer reviews
- Google Maps embed

### Owner-facing

- Single login admin dashboard, mobile-optimized
- Inventory CRUD with auto-embedding for vector search
- Bulk stock toggle
- Unified inbox (leads + tickets) with tap-to-call, tap-to-WhatsApp
- Conversation history view per lead/ticket
- Gallery + review moderation
- Email notifications within 30s of any lead/ticket

### System-level

- RAG-powered knowledge base (20+ docs, multilingual)
- Provider abstraction across all vendors
- Automatic LLM fallback on rate limits or failures
- Rate-limited chat API (abuse + cost protection)
- Strict hallucination guards in system prompt

---

## 7. Process Flow

### Customer flow

1. Customer searches "computer shop Kalyan" or visits via word-of-mouth
2. Lands on site, browses inventory or starts chat
3. Bot detects language, asks clarifying questions
4. Bot calls inventory/knowledge tools as needed
5. Bot captures name + phone with consent
6. Lead/ticket saved + emailed to owner with full context
7. Owner contacts customer personally
8. Sale or repair closes offline

### Owner flow (daily)

1. Morning: open admin dashboard, check overnight leads/tickets
2. Call leads while doing other shop work
3. As stock changes, update inventory in seconds from phone
4. After repairs, upload before/after photo when notable
5. Mark items resolved in inbox

### Provider failure flow

1. Customer chats; primary LLM rate-limited
2. Orchestrator detects, fails over to secondary LLM
3. Conversation continues with imperceptible (~1-2s) delay
4. Logs flag the fallback for engineering review

---

## 8. Future Scopes

### v1.5 (3 months post-launch)

- Marathi language support
- WhatsApp Business API for direct bot conversations on WhatsApp
- Voice input on chatbot (Hindi speakers prefer it)
- Lead analytics for owner ("you got 5 gaming-laptop inquiries this week")
- Cron-based daily summary email to owner

### v2 (6 months)

- Customer accounts / quote history
- Online payment for select transactions (Razorpay)
- Bulk-order quote system for offices
- Multi-location support (if shop expands)
- Service area map for CCTV (heat map of jobs)

### v3+

- Multi-tenant SaaS — offer the same platform to other local shops as a service
- Inventory sync with distributor APIs
- Predictive low-stock alerts based on historical demand
- Public API for the shop's product catalog
- Native mobile apps (React Native, shares codebase)

---

## 9. Conclusion

InfoTech-Next is engineered as a **portfolio-grade, production-quality system** delivered on **zero infrastructure cost**, targeting a real business with a real user (your father's shop).

The architectural decisions — hexagonal layers, provider abstraction, strict ADR discipline, fallback resilience, mobile-first dashboards, multilingual RAG — go meaningfully beyond what a typical side project demonstrates. The depth is intentional: this is the project you talk about for two years on a resume.

The phased plan (6 weeks, ~125 hours part-time) is realistic. The free-tier infrastructure plan is verified. The success metrics are concrete. The acceptance criteria are testable.

**Next step:** confirm the documentation set is acceptable, then begin Phase 1 (Foundation & Infrastructure).

---

## Document Index

| Document                                         | Purpose                                          |
| ------------------------------------------------ | ------------------------------------------------ |
| `01-charter/project-charter.md`                  | The top-level project definition                 |
| `02-requirements/business-requirements.md`       | What the business needs                          |
| `02-requirements/functional-requirements.md`     | What the system must do (FR-XXX traceability)    |
| `02-requirements/non-functional-requirements.md` | Performance, security, quality targets           |
| `03-design/high-level-design.md`                 | Architecture overview                            |
| `03-design/data-model.md`                        | Entities, relationships, indexes                 |
| `03-design/provider-abstraction.md`              | The vendor-swap plan in detail                   |
| `03-design/tech-stack.md`                        | Canonical tech stack reference                   |
| `04-adr/ADR-001 … 010`                           | Architecture Decision Records                    |
| `05-planning/project-plan.md`                    | Phase-by-phase build plan                        |
| `05-planning/risk-register.md`                   | Risks and mitigations                            |
| `05-planning/acceptance-criteria.md`             | Definition of done checklist                     |
| `06-knowledge-base/`                             | RAG source documents (to be authored in Phase 5) |
