# InfoTech-Next

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://infotech-next.vercel.app)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Tests](https://img.shields.io/badge/tests-Vitest-6E9F18?style=flat-square&logo=vitest)](https://vitest.dev)

> An agentic AI commerce assistant and website for **Infotech Systems and Solutions**, a family-run computer shop in Dombivli East, Maharashtra. Customers chat in natural language (English / Hindi / Marathi, typed or spoken) to find products, book repairs and get answers — grounded in the shop's live catalogue, FAQs and a RAG knowledge base.

**🔗 Live:** https://infotech-next.vercel.app

---

## What it does

- **Conversational product discovery** — customers describe what they need ("a laptop for college under ₹50k") and the AI agent searches inventory semantically.
- **Lead & ticket capture** — the agent collects buying intent and repair requests, links them to the chat transcript and emails the owner instantly.
- **Generative chat UI** — product cards, live tool activity, booking confirmations, markdown answers and voice input.
- **Resilient AI** — provider failover (Gemini → Groq chain) inside the model layer, including quota errors that arrive mid-stream.
- **Semantic catalogue search** and similar-product recommendations from stored embeddings.
- **RAG knowledge base** — answers grounded in the shop's real policies, services, and FAQs.
- **Multilingual** — full English, Hindi and Marathi UI (public site + admin); owner-written content is translated by AI with caching; the assistant replies in the customer's language.
- **Owner admin** — dashboard, products, inbox, AI chat transcripts, gallery, reviews, FAQ and **Settings** (phone, address, hours, brands — nothing about the shop is hardcoded).

> **Status:** feature-complete for v1 (Phases 0–7). Launch tasks and owner hand-over: see [docs/06-handover/handover.md](./docs/06-handover/handover.md).

---

## Tech stack

| Layer           | Choice                                 | Why                                 |
| --------------- | -------------------------------------- | ----------------------------------- |
| Framework       | Next.js 14 (App Router)                | SSR, API routes, one deploy target  |
| Language        | TypeScript (strict)                    | Type safety end to end              |
| Styling         | Tailwind CSS v3 + shadcn/ui            | Fast, consistent, accessible UI     |
| LLM             | Gemini 2.5 Flash + Groq failover chain | Free tiers; models set via env      |
| Embeddings      | Gemini embedding-001 (768-dim)         | Semantic search                     |
| Database        | Supabase Postgres + pgvector           | Relational + vector search in one   |
| Email           | Resend                                 | Transactional owner notifications   |
| Auth & Storage  | Supabase                               | Owner login + image hosting         |
| Validation      | Zod                                    | Runtime validation + inferred types |
| Testing         | Vitest                                 | Fast, TS-native                     |
| Hosting         | Vercel                                 | Zero-config Next.js, free tier      |
| Package manager | pnpm                                   | Fast, disk-efficient, strict        |

---

## Architecture

InfoTech-Next uses **hexagonal architecture** (ports & adapters). Business logic depends only on interfaces, never on vendor SDKs. Swapping a provider means writing one adapter and changing one config value — no business-logic changes.

```
┌──────────────────────────────────────────────────┐
│  app/ (Next.js routes)   components/ (React UI)   │
└───────────────────────┬──────────────────────────┘
                        │ depends on
┌───────────────────────▼──────────────────────────┐
│  core/  — business logic (vendor-agnostic)        │
│  agent · services · domain (Zod) · errors         │
└───────────────────────┬──────────────────────────┘
                        │ depends on
┌───────────────────────▼──────────────────────────┐
│  ports/ — TypeScript interfaces (the contract)    │
│  ILlmProvider · IRepository · IVectorStore · …    │
└───────────────────────▲──────────────────────────┘
                        │ implemented by
┌───────────────────────┴──────────────────────────┐
│  adapters/ — vendor implementations               │
│  Gemini · Groq · Supabase · Resend · …            │
│         (wired by infrastructure/container.ts)    │
└────────────────────────────────────────────────────┘
```

**Enforced, not aspirational:** ESLint `no-restricted-imports` rules block vendor SDKs from `core/` and `ports/`, block `core/` from importing `adapters/`, and keep `lib/` a leaf. Violations fail lint and pre-commit.

### Folder structure

```
src/
├── app/              # Next.js pages & API routes
├── components/       # React components (ui, public, admin)
├── core/             # Business logic — vendor-agnostic
│   ├── agent/        # AgentOrchestrator, prompts, tools
│   ├── domain/       # Zod schemas + types (Product, Lead, …)
│   ├── services/     # Application services
│   └── errors/       # DomainError hierarchy
├── ports/            # TypeScript interfaces — the architectural boundary
├── adapters/         # Vendor implementations (LLM, vector, repo, email, …)
├── infrastructure/   # env validation, DI container, factories
└── lib/              # Generic utilities (cn, logger)
```

Each layer has its own README documenting allowed imports.

---

## Quick start

> Full setup details — including how to obtain each API key — are in [CONTRIBUTING.md](./CONTRIBUTING.md).

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9 (`npm install -g pnpm`)

### Setup

```bash
# 1. Clone
git clone https://github.com/Devam45/infotech-next.git
cd infotech-next

# 2. Install dependencies
pnpm install

# 3. Configure environment
cp .env.example .env.local
# then edit .env.local with your real keys (see CONTRIBUTING.md)

# 4. Run the dev server
pnpm dev
# open http://localhost:3000
```

---

## Commands

| Command             | What it does                                            |
| ------------------- | ------------------------------------------------------- |
| `pnpm dev`          | Start the dev server (http://localhost:3000)            |
| `pnpm build`        | Production build                                        |
| `pnpm start`        | Serve the production build                              |
| `pnpm lint`         | ESLint with architecture-boundary rules (warnings fail) |
| `pnpm lint:fix`     | Auto-fix lint issues                                    |
| `pnpm format`       | Format all files with Prettier                          |
| `pnpm format:check` | Check formatting without writing                        |
| `pnpm typecheck`    | TypeScript type-check (no emit)                         |
| `pnpm test`         | Run all tests once (Vitest)                             |
| `pnpm test:watch`   | Run tests in watch mode                                 |
| `pnpm eval:agent`   | Agent routing + provider-failover evals                 |
| `pnpm ingest:kb`    | Embed the knowledge base into pgvector                  |

---

## Documentation

- [CONTRIBUTING.md](./CONTRIBUTING.md) — setup, workflow, conventions
- [docs/03-design/](./docs/03-design/) — high- & low-level design
- [docs/04-adr/](./docs/04-adr/) — architecture decision records
- [docs/06-handover/handover.md](./docs/06-handover/handover.md) — owner guide, env vars, deploy, troubleshooting
- [docs/05-planning/acceptance-report.md](./docs/05-planning/acceptance-report.md) — v1 acceptance results
- [docs/PHASE-1-SUMMARY.md](./docs/PHASE-1-SUMMARY.md) — Phase 1 build log

---

## License

Private project. © Devam Dixit.
