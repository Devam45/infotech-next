# Low-Level Design (LLD) — InfoTech-Next

> **Version:** 1.0
> **Audience:** Engineers implementing the system
> **Companion docs:** `high-level-design.md` (what & why), `provider-abstraction.md` (port details), `api-contracts.md` (HTTP), `agent-design.md` (agent internals)

The LLD bridges architecture (HLD) and code. It specifies the **exact module layout, the function signatures of public APIs, and the data flow through each module**. Implementation is allowed to add private helpers freely; public surfaces are committed contracts.

---

## 1. Repository Layout

```
infotech-next/
├── README.md
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── .env.example
├── .env.local                          (gitignored)
│
├── docs/                               ← all design documentation
│
├── infrastructure/
│   └── db/
│       └── migrations/
│           ├── 0001_initial_schema.sql
│           └── README.md
│
├── public/                             ← static assets
│
├── scripts/                            ← maintenance scripts (run via tsx)
│   ├── ingest-knowledge.ts             ← chunk + embed markdown files
│   ├── embed-products.ts               ← re-embed all products (one-off)
│   └── seed-dev-data.ts                ← optional dev fixtures
│
├── knowledge-base/                     ← source of RAG truth
│   ├── en/
│   │   ├── warranty-policy.md
│   │   ├── payment-methods.md
│   │   └── ...
│   └── hi/
│       └── ...
│
└── src/
    ├── app/                            ← Next.js App Router
    │   ├── (public)/
    │   │   ├── page.tsx                ← home
    │   │   ├── inventory/page.tsx
    │   │   ├── about/page.tsx
    │   │   ├── contact/page.tsx
    │   │   ├── gallery/page.tsx
    │   │   └── faq/page.tsx
    │   ├── admin/
    │   │   ├── layout.tsx              ← auth-protected shell
    │   │   ├── page.tsx                ← dashboard home
    │   │   ├── products/
    │   │   ├── inbox/
    │   │   ├── gallery/
    │   │   ├── reviews/
    │   │   └── settings/
    │   ├── login/page.tsx
    │   ├── api/
    │   │   ├── chat/route.ts           ← agentic chatbot endpoint
    │   │   ├── health/route.ts         ← provider health check
    │   │   ├── products/
    │   │   │   ├── route.ts            ← GET (public)
    │   │   │   └── search/route.ts     ← GET semantic
    │   │   └── admin/                  ← all owner-only
    │   │       ├── products/route.ts
    │   │       ├── products/[id]/route.ts
    │   │       ├── leads/route.ts
    │   │       ├── leads/[id]/route.ts
    │   │       ├── tickets/route.ts
    │   │       ├── tickets/[id]/route.ts
    │   │       ├── gallery/route.ts
    │   │       └── reviews/route.ts
    │   ├── layout.tsx                  ← root layout
    │   └── globals.css
    │
    ├── components/                     ← presentational React only
    │   ├── ui/                         ← shadcn primitives
    │   ├── public/                     ← Hero, ProductCard, ChatWidget…
    │   └── admin/                      ← ProductForm, InboxCard…
    │
    ├── core/                           ← business logic, vendor-agnostic
    │   ├── agent/
    │   │   ├── AgentOrchestrator.ts
    │   │   ├── system-prompt.ts
    │   │   ├── tool-definitions.ts
    │   │   ├── tool-dispatcher.ts
    │   │   └── language-detector.ts
    │   ├── services/
    │   │   ├── InventoryService.ts
    │   │   ├── KnowledgeService.ts
    │   │   ├── LeadService.ts
    │   │   ├── TicketService.ts
    │   │   ├── ConversationService.ts
    │   │   ├── ReviewService.ts
    │   │   └── GalleryService.ts
    │   ├── domain/                     ← pure types + validation
    │   │   ├── Product.ts
    │   │   ├── Lead.ts
    │   │   ├── Ticket.ts
    │   │   ├── Conversation.ts
    │   │   ├── Review.ts
    │   │   ├── GalleryItem.ts
    │   │   └── enums.ts
    │   └── errors/
    │       └── DomainErrors.ts
    │
    ├── ports/                          ← interfaces ONLY
    │   ├── ILlmProvider.ts
    │   ├── IEmbeddingProvider.ts
    │   ├── IVectorStore.ts
    │   ├── IRepository.ts
    │   ├── IEmailProvider.ts
    │   ├── IStorageProvider.ts
    │   └── IAuthProvider.ts
    │
    ├── adapters/                       ← concrete implementations
    │   ├── llm/
    │   │   ├── gemini/GeminiLlmAdapter.ts
    │   │   ├── groq/GroqLlmAdapter.ts
    │   │   └── mock/MockLlmAdapter.ts
    │   ├── embedding/
    │   │   ├── gemini/GeminiEmbeddingAdapter.ts
    │   │   └── mock/MockEmbeddingAdapter.ts
    │   ├── repository/
    │   │   ├── supabase/
    │   │   │   ├── SupabaseRepository.ts        ← façade
    │   │   │   ├── ProductsRepo.ts
    │   │   │   ├── LeadsRepo.ts
    │   │   │   ├── TicketsRepo.ts
    │   │   │   ├── ConversationsRepo.ts
    │   │   │   ├── KnowledgeRepo.ts
    │   │   │   ├── ReviewsRepo.ts
    │   │   │   ├── GalleryRepo.ts
    │   │   │   └── CategoriesRepo.ts
    │   │   └── mock/InMemoryRepository.ts
    │   ├── vector/
    │   │   └── supabase/SupabaseVectorAdapter.ts
    │   ├── email/
    │   │   ├── resend/ResendEmailAdapter.ts
    │   │   └── console/ConsoleEmailAdapter.ts
    │   ├── storage/
    │   │   └── supabase/SupabaseStorageAdapter.ts
    │   └── auth/
    │       └── supabase/SupabaseAuthAdapter.ts
    │
    ├── infrastructure/                 ← wiring, config, observability
    │   ├── container.ts                ← dependency injection
    │   ├── env.ts                      ← env var validation (zod)
    │   ├── logger.ts
    │   ├── rate-limit.ts
    │   ├── i18n.ts
    │   └── factories/
    │       ├── llm.factory.ts
    │       ├── embedding.factory.ts
    │       ├── repository.factory.ts
    │       ├── vector.factory.ts
    │       ├── email.factory.ts
    │       ├── storage.factory.ts
    │       └── auth.factory.ts
    │
    ├── lib/                            ← framework-agnostic utilities
    │   ├── phone.ts
    │   ├── currency.ts
    │   ├── date.ts
    │   └── slug.ts
    │
    └── types/                          ← shared TypeScript types
        └── api.ts
```

### Folder rules

| Folder            | May import from                                   | Must NOT import from                     |
| ----------------- | ------------------------------------------------- | ---------------------------------------- |
| `core/`           | `ports/`, `lib/`, `types/`                        | `adapters/`, vendor SDKs, Next.js, React |
| `ports/`          | `types/`                                          | anything else                            |
| `adapters/`       | `ports/`, `types/`, vendor SDKs                   | `core/`, `app/`                          |
| `infrastructure/` | `ports/`, `adapters/`, `types/`                   | `core/` (it wires core, doesn't call it) |
| `app/`            | `core/`, `infrastructure/`, `components/`, `lib/` | `adapters/` directly                     |
| `components/`     | `lib/`, `types/`                                  | `core/`, `adapters/`                     |

These rules are checked by ESLint (`no-restricted-imports`) and code review.

---

## 2. Module Specifications

This section gives the public signatures every other module is allowed to depend on. Private helpers, internal types, and implementation details are at the engineer's discretion.

### 2.1 Domain types — `src/core/domain/`

Pure TypeScript types and Zod validators. **No business logic, no I/O.**

```ts
// Product.ts
export interface Product {
  id: string;
  name: string;
  categoryId: string;
  brand: string;
  model: string | null;
  specs: Record<string, string | number>;
  description: string | null;
  priceMin: number | null;
  priceMax: number | null;
  quantity: number;
  condition: "new" | "refurbished" | "used";
  isFeatured: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const ProductCreateSchema = z.object({
  /* ... */
});
export const ProductUpdateSchema = z.object({
  /* ... */
});
export type ProductCreate = z.infer<typeof ProductCreateSchema>;
export type ProductUpdate = z.infer<typeof ProductUpdateSchema>;
```

Equivalent for `Lead.ts`, `Ticket.ts`, `Conversation.ts`, `Review.ts`, `GalleryItem.ts`.

### 2.2 Errors — `src/core/errors/DomainErrors.ts`

```ts
export class DomainError extends Error {
  constructor(
    public readonly code: string, // 'VALIDATION', 'NOT_FOUND', 'CONFLICT', 'EXTERNAL'
    message: string,
    public readonly context?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export class ValidationError extends DomainError {
  /* code = 'VALIDATION' */
}
export class NotFoundError extends DomainError {
  /* code = 'NOT_FOUND'  */
}
export class ConflictError extends DomainError {
  /* code = 'CONFLICT'   */
}
export class ExternalError extends DomainError {
  /* code = 'EXTERNAL'   */
}
```

API routes map these to HTTP codes: VALIDATION → 400, NOT_FOUND → 404, CONFLICT → 409, EXTERNAL → 502, default → 500.

### 2.3 Services — `src/core/services/`

Each service is a class taking its dependencies via constructor (manual DI — no framework).

#### InventoryService

```ts
export class InventoryService {
  constructor(
    private repo: IRepository,
    private embeddings: IEmbeddingProvider,
    private vector: IVectorStore,
  ) {}

  list(opts: {
    categorySlug?: string;
    brand?: string;
    activeOnly?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<Product[]>;
  getById(id: string): Promise<Product>;
  create(input: ProductCreate): Promise<Product>; // also embeds
  update(id: string, input: ProductUpdate): Promise<Product>; // re-embeds if name/brand/specs/description changed
  delete(id: string): Promise<void>; // soft delete (is_active=false)
  search(opts: {
    query: string;
    categorySlug?: string;
    brand?: string;
    minBudget?: number;
    maxBudget?: number;
    limit?: number;
  }): Promise<ProductMatch[]>;
  bulkSetQuantity(updates: Array<{ id: string; quantity: number }>): Promise<void>;
}
```

**Embedding behavior:** on create and on update-of-embedding-fields, the service:

1. Builds embedding text: `${name} | ${brand} | ${model ?? ''} | ${categoryName} | ${description ?? ''} | ${specsAsString}`
2. Calls `embeddings.embed()`
3. Persists embedding + embedding_text on the row

#### KnowledgeService

```ts
export class KnowledgeService {
  constructor(
    private repo: IRepository,
    private embeddings: IEmbeddingProvider,
    private vector: IVectorStore,
  ) {}

  query(opts: {
    question: string;
    language?: "en" | "hi";
    category?: string;
    limit?: number;
  }): Promise<KnowledgeMatch[]>;

  // For the ingestion script
  upsertDoc(doc: {
    sourcePath: string;
    title: string;
    category: string;
    language: "en" | "hi" | "mr";
    body: string;
  }): Promise<{ docId: string; chunksWritten: number }>;
}
```

#### LeadService

```ts
export class LeadService {
  constructor(
    private repo: IRepository,
    private email: IEmailProvider,
    private logger: Logger,
  ) {}

  create(input: LeadCreate, opts?: { conversationId?: string }): Promise<Lead>;
  list(filter: { status?: LeadStatus; limit?: number; offset?: number }): Promise<Lead[]>;
  getById(id: string): Promise<Lead>;
  updateStatus(id: string, status: LeadStatus, ownerNotes?: string): Promise<Lead>;
}
```

**Create flow:** validate → insert via repo → kick off owner notification (non-blocking; failures logged but don't fail the operation).

#### TicketService

Mirror of LeadService but for tickets. Adds:

```ts
updateStatus(id: string, status: TicketStatus, ownerNotes?: string): Promise<Ticket>;
```

#### ConversationService

```ts
export class ConversationService {
  constructor(private repo: IRepository) {}

  getOrCreate(sessionId: string, language: "en" | "hi" | "mr"): Promise<Conversation>;
  appendMessages(
    conversationId: string,
    messages: Array<{ role: "user" | "assistant"; text: string; timestamp: Date }>,
  ): Promise<void>;
  setIntent(conversationId: string, intent: IntentType): Promise<void>;
  setCustomerContact(conversationId: string, name: string, phone: string): Promise<void>;
}
```

#### ReviewService / GalleryService

Standard CRUD. Skipping detailed signatures here — same pattern.

### 2.4 Agent core — `src/core/agent/`

#### AgentOrchestrator

The brain. Full design in `agent-design.md`. The LLD-level surface is:

```ts
export interface AgentInput {
  sessionId: string;
  message: string;
  history: Array<{ role: "user" | "assistant"; text: string }>;
}

export interface AgentOutput {
  reply: string;
  conversationId: string;
  language: "en" | "hi";
  toolsUsed: string[]; // names of tools called (for observability)
  fallbackUsed: boolean; // true if secondary LLM kicked in
  hops: number;
}

export class AgentOrchestrator {
  constructor(
    private llm: ILlmProvider,
    private llmFallback: ILlmProvider | undefined,
    private dispatcher: ToolDispatcher,
    private conversations: ConversationService,
    private logger: Logger,
    private opts?: { maxHops?: number; temperature?: number },
  ) {}

  run(input: AgentInput): Promise<AgentOutput>;
}
```

Internal loop is documented in `agent-design.md`.

#### ToolDispatcher

```ts
export class ToolDispatcher {
  constructor(
    private inventory: InventoryService,
    private knowledge: KnowledgeService,
    private leads: LeadService,
    private tickets: TicketService,
  ) {}

  // Single entry point. Routes by name and validates args via Zod schemas.
  execute(
    toolName: string,
    args: unknown,
    ctx: { conversationId: string },
  ): Promise<{ success: boolean; data?: unknown; error?: string }>;
}
```

#### Language detector

```ts
// src/core/agent/language-detector.ts
export function detectLanguage(text: string): "en" | "hi";
```

Pure function. Devanagari Unicode block proportion heuristic. Documented in agent design.

### 2.5 Infrastructure — `src/infrastructure/`

#### container.ts

```ts
export interface AppContainer {
  llm: ILlmProvider;
  llmFallback?: ILlmProvider;
  embeddings: IEmbeddingProvider;
  vector: IVectorStore;
  repo: IRepository;
  email: IEmailProvider;
  storage: IStorageProvider;
  auth: IAuthProvider;
  logger: Logger;
}

export function getContainer(): AppContainer; // singleton, lazily built
```

#### env.ts

```ts
// Validates env vars at startup; throws if anything required is missing.
export const env = EnvSchema.parse(process.env);
```

Zod schema enforces:

- All required keys present
- URLs are URLs
- API keys non-empty
- Numeric values parse as numbers
- Enum-style values are one of the allowed options

#### logger.ts

```ts
export interface Logger {
  debug(msg: string, ctx?: Record<string, unknown>): void;
  info(msg: string, ctx?: Record<string, unknown>): void;
  warn(msg: string, ctx?: Record<string, unknown>): void;
  error(msg: string, err?: unknown, ctx?: Record<string, unknown>): void;
}
```

v1 implementation: structured console logging in dev, JSON in prod. Pluggable later.

#### rate-limit.ts

```ts
// Token-bucket implementation backed by in-memory map for v1.
// Trivially swappable to Redis or Upstash later.
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export function rateLimit(opts: {
  key: string;
  limit: number;
  windowMs: number;
}): Promise<RateLimitResult>;
```

### 2.6 Adapters — `src/adapters/`

Each adapter implements one port. Public surface is the port interface verbatim. Internals (SDK client setup, error translation) are private.

**Standard pattern for any adapter:**

```ts
export class FooAdapter implements IFoo {
  readonly name = "foo";
  private client: VendorClient;

  constructor(opts: { apiKey: string /* other vendor-specific config */ }) {
    this.client = new VendorClient(opts);
  }

  async someMethod(args: PortArgs): Promise<PortResult> {
    try {
      const raw = await this.client.callVendor(/* translated args */);
      return this.toPortResult(raw); // map vendor response to port type
    } catch (err) {
      throw new ExternalError("FOO_FAILED", String(err));
    }
  }

  private toPortResult(raw: VendorResponse): PortResult {
    /* ... */
  }
}
```

---

## 3. Data Flow Diagrams (Detailed)

### 3.1 Customer chat message

```
ChatWidget (browser)
    │ POST /api/chat { message, sessionId, history }
    ▼
app/api/chat/route.ts
    │ - validates body with Zod
    │ - extracts/generates sessionId
    │ - applies rate-limit by sessionId and IP
    │ - calls getContainer()
    ▼
AgentOrchestrator.run()
    │ - detects language
    │ - loads/creates Conversation via ConversationService
    │ - builds system prompt for language
    │ - calls ILlmProvider.complete()    ← may fall back to llmFallback on error
    │   │
    │   ├─ if response has text only → return
    │   └─ if response has toolCalls:
    │        for each call: ToolDispatcher.execute(name, args, ctx)
    │        feed results back to LLM (next iteration)
    │   loop up to MAX_HOPS (=4)
    │
    │ - persists user+assistant messages via ConversationService.appendMessages()
    ▼
Return { reply, conversationId, language, toolsUsed, hops, fallbackUsed }
    ▼
ChatWidget renders reply
```

### 3.2 Owner adds a product

```
ProductForm (admin)
    │ POST /api/admin/products { name, brand, ... }
    ▼
app/api/admin/products/route.ts
    │ - requireOwnerSession()
    │ - validates body with ProductCreateSchema (Zod)
    ▼
InventoryService.create(input)
    │ - inserts row via SupabaseRepository.products.create()
    │ - builds embedding text
    │ - embeddings.embed(text)
    │ - vector.upsertProductEmbedding(id, vector)
    ▼
Returns created Product
    ▼
ProductForm shows success; admin list re-fetches
```

### 3.3 Knowledge ingestion (scripts/ingest-knowledge.ts)

```
For each .md file in knowledge-base/{en,hi}/:
    parse frontmatter → { title, category, language }
    parse body → chunks (~500 tokens each, paragraph-aware, 50-char overlap)
    KnowledgeService.upsertDoc({ sourcePath, title, category, language, body })
        ├─ knowledgeDocs.upsert(...)
        ├─ knowledgeChunks.deleteByDocId(docId)   ← idempotent
        ├─ for each chunk: embeddings.embed(chunk.text)
        └─ knowledgeChunks.bulkInsert(...)
```

---

## 4. Configuration & Environment Variables

`src/infrastructure/env.ts` validates the following keys:

| Key                                | Required            | Example                          | Notes               |
| ---------------------------------- | ------------------- | -------------------------------- | ------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`         | yes                 | `https://abc.supabase.co`        | client-side safe    |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`    | yes                 | `eyJ...`                         | client-side safe    |
| `SUPABASE_SERVICE_ROLE_KEY`        | yes                 | `eyJ...`                         | **server-only**     |
| `LLM_PROVIDER`                     | no (def `gemini`)   | `gemini` \| `groq` \| `mock`     |                     |
| `LLM_FALLBACK_PROVIDER`            | no                  | `groq`                           | empty → no fallback |
| `EMBEDDING_PROVIDER`               | no (def `gemini`)   | `gemini`                         |                     |
| `DB_PROVIDER`                      | no (def `supabase`) | `supabase`                       |                     |
| `VECTOR_PROVIDER`                  | no (def `supabase`) | `supabase`                       |                     |
| `EMAIL_PROVIDER`                   | no (def `resend`)   | `resend` \| `console`            | `console` for dev   |
| `STORAGE_PROVIDER`                 | no (def `supabase`) | `supabase`                       |                     |
| `AUTH_PROVIDER`                    | no (def `supabase`) | `supabase`                       |                     |
| `GEMINI_API_KEY`                   | if using gemini     | `AIza...`                        |                     |
| `GROQ_API_KEY`                     | if using groq       | `gsk_...`                        |                     |
| `RESEND_API_KEY`                   | if using resend     | `re_...`                         |                     |
| `OWNER_EMAIL`                      | yes                 | `owner@shop.com`                 | notification target |
| `FROM_EMAIL`                       | yes                 | `noreply@shop.com`               |                     |
| `OWNER_PHONE`                      | yes                 | `+919876543210`                  |                     |
| `OWNER_WHATSAPP`                   | yes                 | `+919876543210`                  |                     |
| `SHOP_NAME`                        | yes                 | `Infotech Prime`                 |                     |
| `SHOP_ADDRESS`                     | yes                 | `..., Kalyan`                    |                     |
| `SHOP_HOURS`                       | yes                 | `Mon-Sat 10am-9pm`               |                     |
| `RATE_LIMIT_CHAT_PER_SESSION_HOUR` | no (def `30`)       | `30`                             |                     |
| `RATE_LIMIT_CHAT_PER_IP_HOUR`      | no (def `200`)      | `200`                            |                     |
| `AGENT_MAX_HOPS`                   | no (def `4`)        | `4`                              |                     |
| `AGENT_TEMPERATURE`                | no (def `0.7`)      | `0.7`                            |                     |
| `LOG_LEVEL`                        | no (def `info`)     | `debug`\|`info`\|`warn`\|`error` |                     |

A failed `env.ts` validation crashes the server at startup — fast and loud, by design.

---

## 5. Cross-Cutting Concerns

### 5.1 Validation

- Every API route validates body and query with Zod schemas
- Validation failures throw `ValidationError` → 400
- Domain types are themselves built from Zod schemas (single source of truth)

### 5.2 Error handling

Layered approach:

- **Adapters**: catch vendor errors, throw `ExternalError`
- **Services**: catch domain-level issues, throw `ValidationError`/`NotFoundError`/`ConflictError`
- **API routes**: catch all domain errors, map to HTTP via a single `toHttpResponse(err)` helper
- **Unhandled**: 500 with a generic message; details logged

### 5.3 Logging

Every API route logs:

- `info`: route name, latency, status code, sanitized request summary
- `warn`: 4xx responses
- `error`: 5xx responses with stack
- LLM calls log: provider, tokens, latency, tool calls made

PII (phone, email) is hashed in logs unless `LOG_LEVEL=debug`.

### 5.4 Rate limiting

| Resource                      | Limit             | Key       |
| ----------------------------- | ----------------- | --------- |
| `/api/chat`                   | 30/hr per session | sessionId |
| `/api/chat`                   | 200/hr per IP     | client IP |
| `/api/admin/*` login attempts | 5/10min per email | email     |

v1 uses in-memory token bucket per process. Fine for single Vercel instance. Swap to Upstash if multi-instance ever needed.

### 5.5 Authentication

- Owner login via Supabase Auth (email + password)
- API routes under `/api/admin/*` call `requireOwnerSession()` middleware-equivalent at the start
- Public routes (chat, products read) are anonymous
- Service-role key is used ONLY server-side, ONLY inside SupabaseRepository

### 5.6 Internationalization

- UI strings in `src/infrastructure/i18n.ts` keyed by language
- `t('home.hero.title')` style API
- v1 ships with `en` and `hi`; adding `mr` later is a pure data addition

---

## 6. Testing Strategy

| Test type  | Tool               | Lives in                   | What it tests                                          |
| ---------- | ------------------ | -------------------------- | ------------------------------------------------------ |
| Unit       | Vitest             | `*.test.ts` next to source | Pure functions, services with mocked adapters          |
| Adapter    | Vitest             | `adapters/**/tests/`       | Each adapter against real provider (CI uses test keys) |
| API        | Vitest + supertest | `app/api/**/route.test.ts` | HTTP behavior, validation, auth                        |
| Agent eval | Custom runner      | `evals/`                   | Scripted conversations against gold answers            |
| E2E        | Playwright         | `e2e/`                     | Critical user flows end-to-end                         |

**Coverage targets:** core/services 80%, adapters 70% (lots of vendor surface is hard to unit test), API routes 90%.

---

## 7. Build, Run, Deploy

### Local development

```bash
pnpm install
cp .env.example .env.local       # fill in keys
pnpm db:migrate                  # supabase db push
pnpm dev                         # http://localhost:3000
```

### Scripts

| Script                  | Purpose                        |
| ----------------------- | ------------------------------ |
| `pnpm dev`              | Next.js dev server             |
| `pnpm build`            | Production build               |
| `pnpm start`            | Run production build locally   |
| `pnpm test`             | Vitest unit + adapter tests    |
| `pnpm test:e2e`         | Playwright                     |
| `pnpm test:eval`        | Agent eval suite               |
| `pnpm lint`             | ESLint + Prettier check        |
| `pnpm typecheck`        | tsc --noEmit                   |
| `pnpm db:migrate`       | Apply SQL migrations           |
| `pnpm ingest:knowledge` | Run knowledge ingestion script |
| `pnpm embed:products`   | Re-embed all products          |

### Deployment

Push to `main` → Vercel auto-deploys. Branch deploys are previews. Env vars set per Vercel environment.

### Health check

`GET /api/health` returns `{ ok: true, services: { db, llm, email } }` or 503 if any provider is down.

---

## 8. Naming & Style Conventions

- **Files**: `kebab-case.ts` for utilities, `PascalCase.ts` for classes/components
- **Types**: PascalCase
- **Functions/variables**: camelCase
- **Constants**: SCREAMING_SNAKE_CASE only for module-level immutables; otherwise camelCase
- **Boolean fields**: `is*` or `has*` prefix
- **Async fn names**: verb prefix (`createLead`, `searchProducts`, never `lead`)
- **API route handlers**: one HTTP verb per file (`GET`, `POST` named exports per Next.js convention)
- **Indent**: 2 spaces
- **Imports**: absolute paths via `@/` alias to `src/`
- **No `any`**: use `unknown` and narrow

---

## 9. Out of Scope for this LLD

These are deliberately not specified here; refer to the named docs:

- HTTP API request/response shapes → `api-contracts.md` (Doc 3 next? — or this can be a follow-up)
- Agent system prompt content and tool schemas → `agent-design.md` (Doc 3 below)
- UI component design → built per shadcn patterns, no formal LLD needed
- Migration playbook for embedding dimension changes → ADR-005
