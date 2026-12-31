# InfoTech-Next

[![Live site](https://img.shields.io/badge/Live-infotechsys.in-1E40AF?style=for-the-badge)](https://infotechsys.in)
[![CI](https://github.com/Devam45/infotech-next/actions/workflows/ci.yml/badge.svg)](https://github.com/Devam45/infotech-next/actions/workflows/ci.yml)
[![AI quality gate](https://github.com/Devam45/infotech-next/actions/workflows/ai-quality.yml/badge.svg)](https://github.com/Devam45/infotech-next/actions/workflows/ai-quality.yml)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-pgvector-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)

> The website, AI shopping assistant and owner admin for **Infotech Systems and Solutions**, a family-run computer shop in Dombivli East, Maharashtra (since 2010). Customers ask in English, हिन्दी or मराठी, typed or spoken; the assistant answers from the shop's **real stock, FAQs and guides**, and hands buying and repair requests to the owner, Rahul, who follows up from his phone.

**🔗 Live:** [infotechsys.in](https://infotechsys.in)

---

## What it does

**For customers**

- **Ask the shop's assistant**: "a laptop for college under ₹50k" searches the live inventory semantically; "my printer shows offline" is answered from the shop's own guides (RAG), with sources shown.
- **Leave a request in the chat**: buying interest becomes a lead and a repair becomes a ticket, each with a reference code and the consent notice; the owner is emailed at once.
- **Show the problem**: a photo of a cracked screen or an error message gets the likely fault, the 3D machine opened at that part, and one tap to send it to the shop.
- **Choose and compare**: the assistant asks a few questions with answers to tap, and puts products side by side in a table.
- **Browse the shop**: inventory with price ranges (prices are confirmed in person), repair gallery, reviews, FAQs, live opening hours; WhatsApp and call are one tap away everywhere.
- **Ask from your own AI app**: AI apps that support MCP can look up stock, shop hours and FAQs through the public, read-only MCP server at `/api/mcp`; `/connect` shows customers how to add it ([ADR-017](./docs/04-adr/ADR-017-public-mcp-server.md)).
- **Three languages, first-class**: the whole UI, plus AI translation of the owner's content and replies in the customer's language.

**For the owner (admin, phone-first, installable on the home screen)**

- **Inbox** of leads and repair tickets with statuses, **chat transcripts**, **insights** (conversion, languages, model health, answer ratings).
- **Products, gallery, reviews, FAQs and shop settings**: phone, address, hours, brands; nothing about the shop is hardcoded.
- **Alerts with a ready reply**: the owner's phone rings when a customer leaves a request, and a checked reply is waiting to be read, changed and sent.
- **Photo to listing**: a photo of the product and its label fills in the new-product form; the owner checks it and adds price and stock.
- **Copilot**: the owner asks in plain words; the AI proposes changes that only apply after approval, with an audit log.
- **AI assistant on/off switch**: pausing it routes customers to WhatsApp or a call, with no model calls.
- **Privacy requests**: find, export or delete a customer's data (India's DPDP Act 2023).

---

## Architecture

### System

```mermaid
flowchart LR
  subgraph Users
    C["Customer<br/>phone or desktop"]
    O["Owner<br/>admin on phone"]
  end

  subgraph Vercel["Vercel · Mumbai (bom1)"]
    MW["Middleware<br/>session refresh · strict CSP"]
    PUB["Public pages<br/>Server Components"]
    CHAT["/api/chat<br/>streaming agent"]
    ADM["Admin pages<br/>Server Actions"]
    CRON["/api/cron/nightly"]
    DC[("Next data cache<br/>catalogue reads")]
  end

  subgraph Supabase["Supabase · Mumbai"]
    PG[("Postgres + pgvector<br/>RLS on every table")]
    AUTH["Auth<br/>password + TOTP"]
    ST[("Storage<br/>product and repair photos")]
  end

  REDIS[("Upstash Redis<br/>rate limits")]
  LLM["LLMs with failover<br/>Groq · Gemini · Mistral"]
  EMB["Gemini embeddings<br/>768-dim"]
  LF["Langfuse<br/>traces and scores"]
  MAIL["Resend<br/>owner email"]

  C --> PUB
  C --> CHAT
  O --> MW --> ADM
  PUB --> DC --> PG
  CHAT --> REDIS
  CHAT --> LLM
  CHAT --> EMB
  CHAT --> PG
  CHAT --> MAIL
  CHAT -. traces .-> LF
  ADM --> AUTH
  ADM --> PG
  ADM --> ST
  PUB --> ST
  CRON --> PG
  CRON --> LLM
```

### Code: hexagonal (ports and adapters)

Business logic depends only on interfaces, never on vendor SDKs. Swapping a provider means one new adapter and one line in the container. ESLint `no-restricted-imports` rules enforce the boundaries: violations fail lint and CI.

```mermaid
flowchart TB
  APP["app/ · components/<br/>Next.js routes, Server Actions, React UI"]
  CORE["core/<br/>agent · copilot · services · domain (Zod)"]
  PORTS["ports/<br/>ILlmProvider · IRepository · IVectorStore · IRateLimiter …"]
  ADAPT["adapters/<br/>Groq · Gemini · Supabase · Upstash · Resend · Langfuse"]
  INFRA["infrastructure/container.ts<br/>wires adapters to ports, env validation"]

  APP --> CORE --> PORTS
  ADAPT -- implements --> PORTS
  INFRA --> ADAPT
  APP --> INFRA
```

### A chat turn

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant R as /api/chat
  participant L as Rate limits (Redis)
  participant A as Agent
  participant M as Models (failover chain)
  participant D as Postgres + pgvector

  B->>R: message + session id
  R->>L: burst and hourly quotas
  R->>R: validate body · owner's on/off switch
  R->>D: conversation row
  R->>D: semantic cache (first turn)
  alt cached answer
    R-->>B: stream cached answer
  else
    R->>A: run turn
    A->>M: Prompt Guard screens the message
    A->>M: agent call (tools: search_inventory, query_knowledge, ask_choices, create_lead, create_ticket, check_repair_status)
    A->>D: tool calls: vector search, lead/ticket insert
    A->>M: safeguard screens the answer
    R-->>B: stream answer, product cards, sources
  end
  R->>D: transcript + turn metrics (model, latency, tokens)
```

If every model fails, the customer gets a "please WhatsApp or call us" reply in their language, never an error page.

### The owner's loop

```mermaid
flowchart LR
  Q["Customer asks in chat"] --> T{"Buying or repair?"}
  T -- buying --> LEAD["Lead L-…"]
  T -- repair --> TIX["Ticket T-…"]
  LEAD --> E["Email to owner"]
  TIX --> E
  E --> IN["Admin Inbox"]
  IN --> F["Owner calls or WhatsApps"]
  F --> S["Status: contacted → won / lost"]
  S --> AUD[("Status history + audit log")]
  S --> INS["Insights: conversion, languages, models"]
```

### Delivery

```mermaid
flowchart LR
  PR["Pull request"] --> CI["CI: lint · typecheck · build · unit tests · agent evals"]
  PR --> SEC["Dependency audit · secret scan"]
  PR --> GATE{"Touches the agent,<br/>prompts or models?"}
  GATE -- yes --> AIQ["AI quality gate<br/>real models · red-team · quality cases"]
  CI --> PREV["Vercel preview"]
  PREV --> MERGE["Squash merge to main"]
  MERGE --> PROD["Production · infotechsys.in"]
  PROD --> NIGHT["Nightly job: AI grading, maintenance"]
  PROD --> UP["Uptime monitor on /api/health"]
  DEP["Dependabot"] --> PR
```

---

## Engineering highlights

| Area               | What is in place                                                                                                                                                                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AI reliability** | Model failover chain (Groq → Gemini → Mistral) including quota errors mid-stream; semantic answer cache; localized fallback when every model is down.                                                                                                                                   |
| **AI safety**      | Prompt Guard on customer messages, a safeguard model on every answer (flagged answers are never cached), allow-listed links, "AI-generated" label and sources on every answer.                                                                                                          |
| **AI governance**  | Every turn records its prompt version and model; prompt and model changes need the AI quality gate and a change-log entry ([ADR-015](./docs/04-adr/ADR-015-ai-governance.md)); owner kill switch.                                                                                       |
| **Observability**  | OpenTelemetry → Langfuse traces, AI-judge and customer 👍/👎 scores; first-party turn metrics and an insights dashboard.                                                                                                                                                                |
| **Security**       | Owner allowlist with optional TOTP two-step sign-in; httpOnly session cookies; strict per-request CSP on admin and login; row-level security with server-only data access; rate limits shared through Redis; upload content checks.                                                     |
| **Privacy**        | DPDP Act 2023: consent notice at collection, 12-month retention enforced inside Postgres, export and delete on request ([ADR-014](./docs/04-adr/ADR-014-data-protection.md)).                                                                                                           |
| **Performance**    | Shared data cache for catalogue reads, cleared on every write; lean product queries; fonts and animation code off the critical path. Measured costs and ceilings: [capacity.md](./docs/05-planning/capacity.md).                                                                        |
| **Reliability**    | Failing page sections hide instead of breaking the page; three-language last-resort error page; health endpoint with an uptime monitor; server warnings and errors kept 30 days on the admin Insights page; weekly encrypted database backups ([guide](./docs/06-handover/backups.md)). |
| **Supply chain**   | CI actions pinned to commit SHAs, least-privilege tokens, production dependency audit, secret scanning, grouped Dependabot updates.                                                                                                                                                     |

---

## Tech stack

| Layer             | Choice                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Framework         | Next.js 15 (App Router, Server Actions), React 19                                                                              |
| Language          | TypeScript (strict), Zod for runtime validation                                                                                |
| UI                | Tailwind CSS, Radix primitives, framer-motion                                                                                  |
| AI                | Vercel AI SDK; Groq `gpt-oss-120b` primary with a Gemini / Mistral / Groq fallback chain; Prompt Guard 2 and gpt-oss-safeguard |
| Retrieval         | Gemini embeddings (768-dim) in pgvector, HNSW indexes                                                                          |
| Data, auth, files | Supabase: Postgres, Auth (TOTP), Storage                                                                                       |
| Rate limits       | Upstash Redis (atomic sliding window), in-memory fallback                                                                      |
| Observability     | OpenTelemetry, Langfuse                                                                                                        |
| Email             | Resend                                                                                                                         |
| Testing           | Vitest (unit, integration), agent evals, AI quality suite                                                                      |
| Hosting           | Vercel (Mumbai), Vercel Cron                                                                                                   |
| Tooling           | pnpm, ESLint with architecture rules, Prettier, Husky                                                                          |

---

## Folder structure

```
src/
├── app/              # Next.js pages, API routes, Server Actions
├── components/       # React components (ui, public, admin)
├── core/             # Business logic, vendor-agnostic
│   ├── agent/        # Orchestrator, system prompt, tools, multi-agent experiment
│   ├── copilot/      # Owner copilot (proposals, approvals)
│   ├── domain/       # Zod schemas and types
│   └── services/     # Application services
├── ports/            # Interfaces: the architectural boundary
├── adapters/         # Vendor implementations (LLM, vector, repositories, email…)
├── infrastructure/   # DI container, env validation, auth guard, caching
├── i18n/             # English, Hindi, Marathi dictionaries
└── lib/              # Generic utilities
infrastructure/db/    # SQL migrations (run in order)
knowledge-base/       # Shop guides embedded for RAG
```

---

## Quick start

Full setup, including how to get each API key: [CONTRIBUTING.md](./CONTRIBUTING.md).

**Prerequisites:** Node.js 22, pnpm 11.

```bash
git clone https://github.com/Devam45/infotech-next.git
cd infotech-next
pnpm install
cp .env.example .env.local   # fill in your keys
pnpm dev                     # http://localhost:3000
```

Database: run the files in `infrastructure/db/migrations/` in order in the Supabase SQL editor, then `pnpm ingest:kb` to embed the knowledge base.

### Commands

| Command                                              | What it does                                           |
| ---------------------------------------------------- | ------------------------------------------------------ |
| `pnpm dev` / `pnpm build` / `pnpm start`             | Develop, build, serve the production build             |
| `pnpm lint` / `pnpm typecheck` / `pnpm format:check` | Lint (with architecture rules), type-check, formatting |
| `pnpm test`                                          | Unit tests                                             |
| `pnpm test:integration`                              | Integration tests against a real database              |
| `pnpm eval:agent`                                    | Agent routing and failover evals (mocked models)       |
| `pnpm eval:quality`                                  | AI quality gate (real models)                          |
| `pnpm ingest:kb` / `pnpm sync:faq-kb`                | Embed the knowledge base / sync FAQs into it           |
| `pnpm reindex:products`                              | Re-embed products for semantic search                  |

---

## Documentation

- [Architecture decisions (ADRs)](./docs/04-adr/ADR-README.md): hexagonal design, RAG over fine-tuning, observability, data protection, AI governance and more
- [High- and low-level design](./docs/03-design/)
- [Capacity and costs](./docs/05-planning/capacity.md)
- [Acceptance report](./docs/05-planning/acceptance-report.md)
- [Owner guide and training checklist](./docs/06-handover/owner-guide.md) · [Hand-over and operations](./docs/06-handover/handover.md) · [LLMOps setup](./docs/06-handover/setup-llmops.md) · [Backups and restore](./docs/06-handover/backups.md)
- [Contributing](./CONTRIBUTING.md)

---

## License

Private project. © Devam Dixit.
