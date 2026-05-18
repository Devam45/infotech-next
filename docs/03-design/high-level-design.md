# High-Level Design (HLD) — InfoTech-Next

> **Version:** 1.0
> **Audience:** Engineers, architects
> **Companion docs:** Low-Level Design, Provider Abstraction, ADRs

---

## 1. Architectural Style

**Hexagonal Architecture (Ports and Adapters)** with a layered structure.

The business logic ("the agent decides whether to call a tool", "a lead gets created and the owner is notified") is in the _core_. Every external dependency (LLM, database, email, storage, hosting) is behind an _interface_ (port) and implemented by an _adapter_. Swapping providers is a matter of writing a new adapter — never touching core logic.

This is the answer to your "everything must be provider-agnostic" requirement.

---

## 2. The Five Layers

```
┌────────────────────────────────────────────────────────────────┐
│  PRESENTATION LAYER                                            │
│  Next.js pages, React components, Tailwind UI, chat widget     │
│  Mobile-first, server components where possible                │
├────────────────────────────────────────────────────────────────┤
│  API LAYER                                                     │
│  Next.js API routes — thin controllers, request validation     │
│  /api/chat   /api/products   /api/leads   /api/tickets   etc.  │
├────────────────────────────────────────────────────────────────┤
│  CORE / DOMAIN LAYER  ← business logic, no vendor names        │
│  Agent orchestrator, intent classifier, tool dispatcher,       │
│  lead/ticket workflows, validation rules                       │
├────────────────────────────────────────────────────────────────┤
│  PORTS LAYER  ← interfaces only, no implementations            │
│  ILlmProvider, IEmbeddingProvider, IVectorStore, IRepository,  │
│  IEmailProvider, IStorageProvider, IAuthProvider               │
├────────────────────────────────────────────────────────────────┤
│  ADAPTERS LAYER  ← concrete implementations, easily swapped    │
│  GeminiProvider, GroqProvider, OllamaProvider                  │
│  SupabaseRepository, SupabaseVectorStore, SupabaseStorage      │
│  ResendEmailProvider, BrevoEmailProvider                       │
└────────────────────────────────────────────────────────────────┘
```

The flow: a customer message hits the **API layer**, which calls the **core agent orchestrator**, which uses **ports** (declared as TypeScript interfaces), which at runtime are wired to **adapters** chosen by configuration.

---

## 3. System Context

```
                     ┌──────────────────┐
                     │  Shop Customer   │
                     │  (mobile/web)    │
                     └────────┬─────────┘
                              │ HTTPS
                              ▼
   ┌─────────────────────────────────────────────────────┐
   │                  SAATHI WEB APP                     │
   │  (Next.js — hosted on Vercel / Cloudflare / etc.)   │
   │                                                     │
   │  ┌─────────────────┐    ┌──────────────────┐        │
   │  │  Public Site +  │    │  Admin Dashboard │        │
   │  │  Chat Widget    │    │  (owner only)    │        │
   │  └─────────────────┘    └──────────────────┘        │
   │              │                    │                 │
   │              └────────┬───────────┘                 │
   │                       ▼                             │
   │           ┌─────────────────────┐                   │
   │           │   Agent Core +      │                   │
   │           │   API Routes        │                   │
   │           └─────────────────────┘                   │
   └──────┬─────────┬─────────┬──────────┬───────────────┘
          │         │         │          │
          ▼         ▼         ▼          ▼
     ┌────────┐ ┌────────┐ ┌───────┐ ┌────────┐
     │  LLM   │ │   DB   │ │ Email │ │Storage │
     │ Gemini │ │Supabase│ │Resend │ │Supabase│
     │ (Groq  │ │(Postgres+│(Brevo │ │  (S3,  │
     │fallback│ │pgvector)│fallback│ │ R2...) │
     └────────┘ └────────┘ └───────┘ └────────┘
                                          │
                                          ▼
                                   ┌──────────────┐
                                   │  Shop Owner  │
                                   │ (email/phone)│
                                   └──────────────┘
```

---

## 4. Component Inventory

### 4.1 Presentation

| Component      | Purpose                                    |
| -------------- | ------------------------------------------ |
| HomePage       | Hero, services, featured products, reviews |
| InventoryPage  | Filter/search products                     |
| ChatWidget     | Floating button + chat panel               |
| AboutPage      | Owner bio, shop story                      |
| ContactPage    | Phone, WhatsApp, map, form                 |
| GalleryPage    | Before/after repair pairs                  |
| AdminLayout    | Auth-protected shell                       |
| ProductManager | List/add/edit products                     |
| InboxView      | Leads + tickets                            |
| GalleryManager | Upload before/after pairs                  |
| ReviewManager  | Approve/feature reviews                    |

### 4.2 Core Domain

| Service               | Purpose                                       |
| --------------------- | --------------------------------------------- |
| `AgentOrchestrator`   | Runs the agent loop: LLM → tool → LLM → reply |
| `IntentClassifier`    | Heuristic + LLM-based intent detection        |
| `LanguageDetector`    | Detects English vs Hindi                      |
| `LeadService`         | Creates leads, deduplicates, validates        |
| `TicketService`       | Creates repair/install tickets                |
| `InventoryService`    | Product CRUD, semantic search                 |
| `KnowledgeService`    | RAG query handler                             |
| `NotificationService` | Sends owner notifications                     |
| `ConversationStore`   | Persists chat history                         |

### 4.3 Ports (interfaces)

| Port                 | Contract                                                          |
| -------------------- | ----------------------------------------------------------------- |
| `ILlmProvider`       | `complete(messages, tools?) → response with text + functionCalls` |
| `IEmbeddingProvider` | `embed(text) → number[]`                                          |
| `IVectorStore`       | `searchProducts(query)`, `searchKnowledge(query)`, `upsert()`     |
| `IRepository`        | Tables: products, leads, tickets, conversations, etc.             |
| `IEmailProvider`     | `send({to, subject, html})`                                       |
| `IStorageProvider`   | `upload(file, path)`, `getUrl(path)`, `delete(path)`              |
| `IAuthProvider`      | `signIn`, `signOut`, `getSession`, `requireOwner`                 |

### 4.4 Adapters (initial implementations)

| Adapter                     | Implements         | Provider                  |
| --------------------------- | ------------------ | ------------------------- |
| `GeminiLlmAdapter`          | ILlmProvider       | Google Gemini             |
| `GroqLlmAdapter`            | ILlmProvider       | Groq                      |
| `OllamaLlmAdapter`          | ILlmProvider       | Local Ollama (dev only)   |
| `GeminiEmbeddingAdapter`    | IEmbeddingProvider | Gemini text-embedding-004 |
| `OpenAIEmbeddingAdapter`    | IEmbeddingProvider | OpenAI ada-002 (future)   |
| `SupabaseRepositoryAdapter` | IRepository        | Supabase Postgres         |
| `SupabaseVectorAdapter`     | IVectorStore       | Supabase pgvector         |
| `ResendEmailAdapter`        | IEmailProvider     | Resend                    |
| `BrevoEmailAdapter`         | IEmailProvider     | Brevo (fallback)          |
| `SupabaseStorageAdapter`    | IStorageProvider   | Supabase Storage          |
| `SupabaseAuthAdapter`       | IAuthProvider      | Supabase Auth             |

---

## 5. Provider Wiring (Dependency Injection)

A simple factory module reads environment configuration and instantiates the right adapters:

```
src/infrastructure/container.ts

export function buildContainer(): AppContainer {
  return {
    llm: createLlmProvider(process.env.LLM_PROVIDER ?? "gemini"),
    embeddings: createEmbeddingProvider(process.env.EMBEDDING_PROVIDER ?? "gemini"),
    repository: createRepository(process.env.DB_PROVIDER ?? "supabase"),
    vectorStore: createVectorStore(process.env.VECTOR_PROVIDER ?? "supabase"),
    email: createEmailProvider(process.env.EMAIL_PROVIDER ?? "resend"),
    storage: createStorageProvider(process.env.STORAGE_PROVIDER ?? "supabase"),
    auth: createAuthProvider(process.env.AUTH_PROVIDER ?? "supabase"),
  };
}
```

**To swap a provider:** add a new adapter file, register it in the corresponding `create...` factory, change one env variable. Zero changes to business logic.

---

## 6. Data Flow — Chat Request

```
1. Customer sends message via ChatWidget
   ↓
2. POST /api/chat { message, sessionId, history }
   ↓
3. API route loads container, gets AgentOrchestrator
   ↓
4. AgentOrchestrator:
   a. Detects language (heuristic)
   b. Loads conversation from ConversationStore
   c. Calls ILlmProvider.complete() with system prompt + history + tools
   ↓
5. LLM response:
   - Text only → return to customer
   - Tool call(s) → AgentOrchestrator dispatches:
     • search_inventory → InventoryService → IEmbeddingProvider + IVectorStore
     • query_knowledge → KnowledgeService → IEmbeddingProvider + IVectorStore
     • create_lead → LeadService → IRepository + NotificationService
     • create_ticket → TicketService → IRepository + NotificationService
   ↓
6. Tool results fed back to LLM (second turn)
   ↓
7. Final reply assembled, conversation persisted, response streamed to widget
```

---

## 7. Data Flow — Inventory Update by Owner

```
1. Owner logs into /admin (IAuthProvider)
   ↓
2. Owner edits a product (PATCH /api/admin/products/:id)
   ↓
3. API validates input, calls InventoryService.update()
   ↓
4. InventoryService:
   a. Writes via IRepository
   b. Triggers re-embedding via IEmbeddingProvider
   c. Stores new embedding via IVectorStore
   ↓
5. Owner sees updated product in dashboard list
```

---

## 8. Why This Architecture

### Vendor flexibility (your requirement)

Every external dependency is replaceable. You don't get locked in. If Gemini's free tier disappears tomorrow, you swap to Groq or local Ollama with a config change. If Vercel changes terms, you deploy the same Next.js app to Cloudflare Pages, Railway, or self-hosted.

### Testability

Business logic is pure functions over interfaces. Unit tests inject mock adapters — no real Gemini calls, no real database in tests.

### Onboarding velocity

A new developer reads `core/` to understand _what_ the system does, and `adapters/` separately to understand _how_ it talks to vendors. Concerns are clearly separated.

### Career value

"Hexagonal architecture with provider abstraction" is something senior engineers actively look for in candidates. This isn't over-engineering for a portfolio project — it's the right amount of engineering done deliberately.

---

## 9. Deployment Topology

```
┌──────────────────────────────────────────────────────┐
│  CDN / Edge (Vercel / Cloudflare Pages)              │
│  Static assets, edge functions for /api/chat         │
└──────────────────────────────────────────────────────┘
                       │
┌──────────────────────────────────────────────────────┐
│  Application Runtime                                 │
│  Next.js Server (Vercel / Railway / Render / Fly.io) │
│  - Public routes                                     │
│  - /api/* routes                                     │
│  - /admin/* routes                                   │
└──────────────────────────────────────────────────────┘
                       │
┌──────────────────────────────────────────────────────┐
│  Data Plane (Supabase or self-hosted Postgres)       │
│  - Tables                                            │
│  - pgvector index                                    │
│  - Auth                                              │
│  - Storage buckets                                   │
└──────────────────────────────────────────────────────┘
```

**Hosting must remain swappable.** The application is a plain Next.js app — it can run anywhere Node 20 runs. No vendor-specific deployment magic is allowed in `core/` or `api/`.

---

## 10. Quality Attributes (How NFRs Are Met)

| NFR                      | How HLD addresses it                                                      |
| ------------------------ | ------------------------------------------------------------------------- |
| Performance              | Edge functions for chat, HNSW vector index, pgvector for sub-100ms search |
| Scalability              | Stateless app servers; horizontal scaling possible via host               |
| Reliability              | LLM fallback chain (Gemini → Groq); email is best-effort                  |
| Security                 | Service-role key never in client; RLS for all public reads/writes         |
| Maintainability          | Ports + adapters; ADRs document all major choices                         |
| Cost                     | Free tier providers; abstraction enables migration when needed            |
| Vendor lock-in avoidance | Every external dependency behind an interface                             |

---

## 11. What's NOT In This Architecture (Intentionally)

| Excluded                   | Why                                                                     |
| -------------------------- | ----------------------------------------------------------------------- |
| Microservices              | Single team, single domain, single deployable — monolith is correct     |
| Message queue (Kafka, SQS) | Volume doesn't justify it; direct DB writes are fine                    |
| Redis cache                | Page load times are already fast; premature optimization                |
| GraphQL                    | REST + tRPC pattern is enough; no clients need complex queries          |
| Containerization for app   | Next.js on Vercel doesn't need Docker; can add later if hosting changes |
| Kubernetes                 | Massive overkill                                                        |
| Event sourcing             | No business need; standard CRUD fits the domain                         |

These choices keep complexity proportional to scale. If the shop grows into a chain of 20 locations, several of these would become justified — and the hexagonal architecture makes those additions surgical rather than rewrites.
