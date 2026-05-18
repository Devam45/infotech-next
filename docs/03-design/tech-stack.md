# Final Tech Stack — InfoTech-Next

> **Version:** 1.0
> Single source of truth for all technology choices. Each row links to the ADR documenting the decision.

---

## Stack at a Glance

| Layer                          | Technology                                    | Why                                         | ADR                                                    |
| ------------------------------ | --------------------------------------------- | ------------------------------------------- | ------------------------------------------------------ |
| **Architecture**               | Hexagonal (ports & adapters)                  | Provider independence                       | [ADR-001](../04-adr/ADR-001-hexagonal-architecture.md) |
| **Application**                | Next.js 14 (App Router)                       | Single monolith, end-to-end TypeScript      | [ADR-002](../04-adr/ADR-002-nextjs-monolith.md)        |
| **Language**                   | TypeScript 5                                  | Type safety end-to-end                      | —                                                      |
| **UI Library**                 | React 18                                      | Industry standard                           | —                                                      |
| **Styling**                    | Tailwind CSS 3                                | Mobile-first utility-first                  | —                                                      |
| **Component Library**          | shadcn/ui                                     | Copy-paste, no runtime cost                 | —                                                      |
| **Icons**                      | Lucide React                                  | Open source, comprehensive                  | —                                                      |
| **Form Validation**            | Zod                                           | TypeScript-native schemas                   | —                                                      |
| **LLM (primary)**              | Google Gemini 2.0 Flash                       | Free tier + function calling + multilingual | [ADR-003](../04-adr/ADR-003-primary-llm-gemini.md)     |
| **LLM (fallback)**             | Groq (Llama 3.3 70B)                          | Free, fast inference for resilience         | [ADR-003](../04-adr/ADR-003-primary-llm-gemini.md)     |
| **Embeddings**                 | Gemini text-embedding-004 (768d)              | Free, multilingual, paired with primary     | [ADR-005](../04-adr/ADR-005-embedding-strategy.md)     |
| **Database**                   | Supabase Postgres                             | Free 500 MB, RLS, India region              | [ADR-004](../04-adr/ADR-004-supabase-data-platform.md) |
| **Vector Store**               | Supabase pgvector                             | Same DB, HNSW indexes, fast                 | [ADR-004](../04-adr/ADR-004-supabase-data-platform.md) |
| **Auth**                       | Supabase Auth                                 | Built-in, free, email/password              | [ADR-004](../04-adr/ADR-004-supabase-data-platform.md) |
| **File Storage**               | Supabase Storage                              | 1 GB free, simple API                       | [ADR-004](../04-adr/ADR-004-supabase-data-platform.md) |
| **Email Delivery**             | Resend                                        | 3,000/month free, great DX                  | —                                                      |
| **Hosting (default)**          | Vercel                                        | Free tier fits Next.js perfectly            | —                                                      |
| **Source Control**             | GitHub                                        | Industry standard, free                     | —                                                      |
| **CI/CD**                      | GitHub Actions + Vercel auto-deploy           | Free, integrated                            | —                                                      |
| **Maps**                       | Google Maps embed                             | Free without API key for embeds             | —                                                      |
| **WhatsApp**                   | wa.me link (v1); WhatsApp Business API (v1.5) | Free for click-to-chat                      | —                                                      |
| **Analytics (optional, v1.5)** | Plausible self-hosted or Umami                | Privacy-friendly, free                      | —                                                      |
| **Monitoring (v1.5)**          | Sentry free tier                              | Error tracking                              | —                                                      |
| **Knowledge Base format**      | Markdown with frontmatter                     | Plain text, versionable                     | [ADR-008](../04-adr/ADR-008-rag-over-finetuning.md)    |
| **Package Manager**            | pnpm                                          | Faster, disk-efficient                      | —                                                      |
| **Linter**                     | ESLint + Prettier                             | Standard                                    | —                                                      |
| **Testing**                    | Vitest + Playwright                           | Unit + E2E                                  | —                                                      |

---

## All-Providers Matrix (What's Swappable)

| Concern    | v1 Default        | Hot-swap Alternatives                               | Swap Effort                    |
| ---------- | ----------------- | --------------------------------------------------- | ------------------------------ |
| LLM        | Gemini            | Groq, Claude, OpenAI, Ollama, OpenRouter            | New adapter file + env var     |
| Embeddings | Gemini            | OpenAI, Cohere, local                               | New adapter + schema dim check |
| DB         | Supabase Postgres | Neon, Railway PG, self-hosted PG                    | New repo adapter               |
| Vector     | pgvector          | Qdrant, Pinecone, Weaviate, Chroma                  | New vector adapter             |
| Auth       | Supabase Auth     | Clerk, Auth0, custom JWT                            | New auth adapter               |
| Storage    | Supabase Storage  | Cloudflare R2, AWS S3, Bunny                        | New storage adapter            |
| Email      | Resend            | Brevo, SES, Mailgun                                 | New email adapter              |
| Hosting    | Vercel            | Cloudflare Pages, Railway, Render, Fly, self-hosted | DNS + config                   |
| Maps       | Google embed      | OpenStreetMap, Mapbox                               | Component swap                 |

---

## Free Tier Capacity (Realistic v1 Budget)

| Service          | Free Limit                                | Expected v1 Usage | Headroom             |
| ---------------- | ----------------------------------------- | ----------------- | -------------------- |
| Vercel           | 100 GB bandwidth/mo, 100 GB-hr serverless | ~5 GB             | Comfortable          |
| Supabase DB      | 500 MB                                    | < 50 MB           | 10x headroom         |
| Supabase Storage | 1 GB                                      | < 200 MB (images) | 5x                   |
| Supabase Auth    | 50,000 MAU                                | 1 (owner)         | Effectively infinite |
| Gemini API       | 15 RPM, 1,500 RPD                         | ~100-300 RPD      | 5x                   |
| Groq (fallback)  | 30 RPM (free tier varies)                 | only on fallback  | Plenty               |
| Resend           | 3,000 emails/month, 100/day               | < 50/month        | 60x                  |
| GitHub Actions   | 2,000 mins/month                          | < 200 mins        | 10x                  |

**Conclusion:** Free tier covers v1 with substantial headroom. If shop traffic grows 5–10x, paid tiers kick in at < ₹3,000/month total.

---

## Local Development Stack

| Concern | Local Dev Default                                                  |
| ------- | ------------------------------------------------------------------ |
| LLM     | `ollama` adapter with Llama 3.1 8B (or use real Gemini key — free) |
| DB      | Local Supabase via Supabase CLI (docker)                           |
| Storage | Local Supabase storage emulator                                    |
| Email   | `console` adapter (logs emails to stdout)                          |
| Hosting | `next dev` on localhost:3000                                       |

A `.env.local.example` documents the full set of variables.

---

## Removed Tooling (Considered and Rejected)

| Tool                   | Why Not                                                        |
| ---------------------- | -------------------------------------------------------------- |
| LangChain / LlamaIndex | Overkill for 4 tools; obscures control flow; framework lock-in |
| Redis                  | No real caching need at this scale                             |
| RabbitMQ / SQS         | No async job volume yet                                        |
| Docker (for the app)   | Vercel handles it; Docker adds friction for solo dev           |
| Kubernetes             | Massive overkill                                               |
| GraphQL                | Plain REST is enough; no client demands it                     |
| MongoDB                | Relational data fit is better in Postgres                      |
| Firebase               | Lock-in stronger than Supabase; NoSQL mismatch                 |
| Stripe / Razorpay      | No payments in v1 (ADR-006)                                    |
| OpenTelemetry          | Out of scope; add in v1.5 if observability becomes a need      |

These are deferred, not banned. Each will be reconsidered with its own ADR if a real need emerges.
