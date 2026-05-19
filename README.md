# InfoTech-Next

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://infotech-next.vercel.app)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)

> **🔗 Live Demo:** https://infotech-next.vercel.app

> A full-stack agentic AI commerce assistant for **Infotech Prime**, a local computer retail and repair shop in Kalyan, Maharashtra.

[![Status](https://img.shields.io/badge/status-planning_complete-blue)]()
[![Stack](https://img.shields.io/badge/stack-Next.js%20%7C%20Supabase%20%7C%20Gemini-informational)]()
[![Cost](https://img.shields.io/badge/cost-%E2%82%B90%2Fmonth-success)]()
[![Architecture](https://img.shields.io/badge/architecture-hexagonal-blueviolet)]()

---

## What it does

A mobile-first website with an AI assistant that mirrors the in-shop experience:

- **Live inventory** — customers browse stock with filter, search, and semantic similarity
- **Agentic chatbot** — handles four intents (buy, repair, CCTV install, general info) in English and Hindi
- **Owner dashboard** — mobile-optimized admin panel for the non-technical shop owner
- **Lead capture** — every qualified inquiry is emailed to the owner with full context

## What makes it interesting

| Aspect       | Choice                                                                   |
| ------------ | ------------------------------------------------------------------------ |
| Architecture | Hexagonal (ports & adapters) — every vendor is swappable via env var     |
| Cost         | ₹0/month on free tiers (Vercel + Supabase + Gemini + Resend)             |
| Languages    | English + Hindi (Marathi planned for v1.5)                               |
| Pattern      | RAG over fine-tuning; native function calling with strict tool contracts |
| Resilience   | Automatic LLM fallback from Gemini → Groq on rate limit/failure          |

## Status

**Phase 0 (Documentation) is complete.** All architectural decisions documented; database migration ready; build plan locked.

```
[x] Phase 0: Discovery & Documentation
[ ] Phase 1: Foundation & Infrastructure
[ ] Phase 2: Core Backend (DB + Adapters)
[ ] Phase 3: Admin Dashboard
[ ] Phase 4: Public Site Shell
[ ] Phase 5: RAG & Knowledge Base
[ ] Phase 6: Agent & Chatbot
[ ] Phase 7: Polish & Multilingual
[ ] Phase 8: Testing & Handover
```

## Project Structure

The codebase follows **hexagonal architecture** (ports & adapters):

src/
├── app/ # Next.js pages, API routes
├── components/ # React components (ui, public, admin)
├── core/ # Business logic — vendor-agnostic
├── ports/ # TypeScript interfaces (the architectural boundary)
├── adapters/ # Vendor implementations (Gemini, Supabase, Resend)
├── infrastructure/ # Cross-cutting (env, container, logger)
└── lib/ # Generic utilities

Each layer has its own README explaining the rules and allowed imports.

**Key principle:** `core/` never imports vendor SDKs or `adapters/`. Swapping a vendor means writing one new adapter file — never refactoring business logic. See [docs/03-design/](./docs/03-design/) and [ADR-001](./docs/04-adr/) for details.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind, shadcn/ui
- **Backend:** Next.js API routes, hexagonal architecture
- **Database:** Supabase Postgres (Mumbai region) with pgvector
- **AI:** Google Gemini 2.0 Flash (primary) + Groq Llama 3.3 70B (fallback)
- **Embeddings:** Gemini text-embedding-004 (768 dim)
- **Email:** Resend
- **Hosting:** Vercel

Every vendor above is replaceable via one environment variable. See [provider-abstraction.md](./docs/03-design/provider-abstraction.md).

## Documentation

The full design lives in [`docs/`](./docs):

- [Executive Summary](./docs/EXECUTIVE-SUMMARY.md) — start here
- [Project Charter](./docs/01-charter/project-charter.md)
- [Requirements](./docs/02-requirements) — BRD, FRD, NFR
- [Design](./docs/03-design) — HLD, LLD, Data Model, Provider Abstraction, Tech Stack, Agent Design
- [Architecture Decision Records](./docs/04-adr) — 10 ADRs covering every major choice
- [Planning](./docs/05-planning) — Project Plan, Risk Register, Acceptance Criteria
- [Word documents](./docs/word) — printable / shareable versions

## Database

The full Postgres schema (Supabase + pgvector) is at [`infrastructure/db/migrations/0001_initial_schema.sql`](./infrastructure/db/migrations/0001_initial_schema.sql).

## License

Private project. Not licensed for public reuse without permission.

## Author

Built solo as a portfolio-grade project that also serves a real local business.
