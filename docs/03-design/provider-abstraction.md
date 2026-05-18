# Provider Abstraction Plan — InfoTech-Next

> **Version:** 1.0
> **Goal:** Every external vendor is swappable by changing one environment variable and writing one adapter file. No business logic ever imports a vendor SDK directly.

This document is the single source of truth for **which things are abstracted** and **how they're abstracted**.

---

## 1. The Rules

1. **Core domain code NEVER imports vendor SDKs.** Not `@google/generative-ai`, not `@supabase/supabase-js`, not `resend`. Only `adapters/` import vendor SDKs.

2. **All abstractions are TypeScript interfaces** living in `src/ports/`. Core code depends on interfaces, never concrete classes.

3. **Adapters live in `src/adapters/<concern>/<vendor>/`**. One folder per vendor implementation.

4. **A factory module in `src/infrastructure/container.ts` wires adapters at startup** based on environment variables.

5. **Tests inject mock adapters** — no real vendor calls in unit/integration tests.

---

## 2. What's Abstracted (and Why)

| Concern            | Why abstract                                  | Default v1                       | Alternates                                                   |
| ------------------ | --------------------------------------------- | -------------------------------- | ------------------------------------------------------------ |
| LLM                | Free tier limits change; quality varies       | Gemini 2.0 Flash                 | Groq (Llama 3.3 70B), Anthropic Claude, OpenAI, local Ollama |
| Embeddings         | Different providers have different dims/costs | Gemini text-embedding-004 (768d) | OpenAI ada-002 (1536d), Cohere, local SentenceTransformers   |
| Relational DB      | Hosted DB pricing/terms shift                 | Supabase Postgres                | Neon, Railway Postgres, self-hosted Postgres                 |
| Vector Store       | Could move out of DB for scale                | Supabase pgvector                | Qdrant, Pinecone, Weaviate, ChromaDB                         |
| Email              | Free tier limits, deliverability              | Resend                           | Brevo, AWS SES, Mailgun, SendGrid                            |
| File Storage       | Egress/storage pricing differs                | Supabase Storage                 | Cloudflare R2, AWS S3, Bunny.net                             |
| Auth               | May want SSO later                            | Supabase Auth                    | Clerk, Auth0, custom JWT                                     |
| Hosting            | Platform terms can change                     | Vercel                           | Cloudflare Pages, Railway, Render, Fly.io, self-hosted       |
| Maps embed         | Free tier policies                            | Google Maps embed                | OpenStreetMap, Mapbox                                        |
| Analytics (future) | Privacy + cost                                | None v1                          | Plausible, Umami, GA4                                        |
| Image CDN (future) | Egress                                        | None v1 (Supabase native)        | Cloudflare Images, ImageKit, Cloudinary                      |

---

## 3. Port Interfaces

### 3.1 ILlmProvider

```ts
// src/ports/ILlmProvider.ts

export interface ChatMessage {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  toolCallId?: string; // for tool responses
  toolCalls?: ToolCall[]; // for assistant messages
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: JsonSchema; // OpenAI/Gemini compatible JSON Schema
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface LlmResponse {
  text: string;
  toolCalls: ToolCall[];
  finishReason: "stop" | "tool_calls" | "length" | "error";
  usage?: { inputTokens: number; outputTokens: number };
  latencyMs: number;
}

export interface CompletionOptions {
  systemPrompt: string;
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  temperature?: number;
  maxTokens?: number;
}

export interface ILlmProvider {
  readonly name: string;
  complete(options: CompletionOptions): Promise<LlmResponse>;
}
```

### 3.2 IEmbeddingProvider

```ts
// src/ports/IEmbeddingProvider.ts

export interface IEmbeddingProvider {
  readonly name: string;
  readonly dimensions: number;
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}
```

> Note: dimensions vary across providers (Gemini 768, OpenAI 1536, etc.). The Postgres `vector` column must match. ADR-005 documents this constraint.

### 3.3 IVectorStore

```ts
// src/ports/IVectorStore.ts

export interface ProductMatch {
  id: string;
  name: string;
  brand: string;
  model: string | null;
  categoryName: string;
  specs: Record<string, unknown>;
  description: string | null;
  priceMin: number | null;
  priceMax: number | null;
  quantity: number;
  condition: string;
  similarity: number;
}

export interface KnowledgeMatch {
  chunkId: string;
  docId: string;
  docTitle: string;
  docCategory: string;
  content: string;
  similarity: number;
}

export interface IVectorStore {
  searchProducts(opts: {
    embedding: number[];
    threshold?: number;
    limit?: number;
    categorySlug?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
  }): Promise<ProductMatch[]>;

  searchKnowledge(opts: {
    embedding: number[];
    threshold?: number;
    limit?: number;
    language?: "en" | "hi";
    category?: string;
  }): Promise<KnowledgeMatch[]>;

  upsertProductEmbedding(productId: string, embedding: number[]): Promise<void>;
  upsertKnowledgeChunk(chunkId: string, embedding: number[]): Promise<void>;
}
```

### 3.4 IRepository

```ts
// src/ports/IRepository.ts

export interface IRepository {
  products: IProductRepo;
  leads: ILeadRepo;
  tickets: ITicketRepo;
  conversations: IConversationRepo;
  knowledgeDocs: IKnowledgeDocRepo;
  knowledgeChunks: IKnowledgeChunkRepo;
  reviews: IReviewRepo;
  gallery: IGalleryRepo;
  categories: ICategoryRepo;
}

// Each sub-interface has: list, getById, create, update, delete, plus domain-specific queries.
// See low-level-design.md for the full definitions.
```

### 3.5 IEmailProvider

```ts
// src/ports/IEmailProvider.ts

export interface EmailMessage {
  to: string;
  from?: string;
  subject: string;
  html: string;
  text?: string;
}

export interface IEmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<{ id: string }>;
}
```

### 3.6 IStorageProvider

```ts
// src/ports/IStorageProvider.ts

export interface IStorageProvider {
  readonly name: string;
  upload(opts: {
    path: string;
    data: Buffer | Blob;
    contentType: string;
  }): Promise<{ path: string }>;
  getPublicUrl(path: string): string;
  delete(path: string): Promise<void>;
}
```

### 3.7 IAuthProvider

```ts
// src/ports/IAuthProvider.ts

export interface Session {
  userId: string;
  email: string;
  expiresAt: Date;
}

export interface IAuthProvider {
  readonly name: string;
  signInWithPassword(email: string, password: string): Promise<Session>;
  signOut(token: string): Promise<void>;
  getSession(token: string): Promise<Session | null>;
}
```

---

## 4. Container & Factory Pattern

### 4.1 The container

```ts
// src/infrastructure/container.ts

export interface AppContainer {
  llm: ILlmProvider;
  llmFallback?: ILlmProvider;
  embeddings: IEmbeddingProvider;
  vectorStore: IVectorStore;
  repository: IRepository;
  email: IEmailProvider;
  storage: IStorageProvider;
  auth: IAuthProvider;
}

let _container: AppContainer | null = null;

export function getContainer(): AppContainer {
  if (!_container) _container = buildContainer();
  return _container;
}

function buildContainer(): AppContainer {
  return {
    llm: createLlm(process.env.LLM_PROVIDER ?? "gemini"),
    llmFallback: process.env.LLM_FALLBACK ? createLlm(process.env.LLM_FALLBACK) : undefined,
    embeddings: createEmbeddings(process.env.EMBEDDING_PROVIDER ?? "gemini"),
    vectorStore: createVectorStore(process.env.VECTOR_PROVIDER ?? "supabase"),
    repository: createRepository(process.env.DB_PROVIDER ?? "supabase"),
    email: createEmail(process.env.EMAIL_PROVIDER ?? "resend"),
    storage: createStorage(process.env.STORAGE_PROVIDER ?? "supabase"),
    auth: createAuth(process.env.AUTH_PROVIDER ?? "supabase"),
  };
}
```

### 4.2 Per-concern factories

```ts
// src/infrastructure/factories/llm.factory.ts

import type { ILlmProvider } from "@/ports/ILlmProvider";

export function createLlm(provider: string): ILlmProvider {
  switch (provider) {
    case "gemini": {
      const { GeminiLlmAdapter } = require("@/adapters/llm/gemini/GeminiLlmAdapter");
      return new GeminiLlmAdapter({ apiKey: process.env.GEMINI_API_KEY! });
    }
    case "groq": {
      const { GroqLlmAdapter } = require("@/adapters/llm/groq/GroqLlmAdapter");
      return new GroqLlmAdapter({ apiKey: process.env.GROQ_API_KEY! });
    }
    case "ollama": {
      const { OllamaLlmAdapter } = require("@/adapters/llm/ollama/OllamaLlmAdapter");
      return new OllamaLlmAdapter({ baseUrl: process.env.OLLAMA_URL! });
    }
    case "anthropic": {
      const { AnthropicLlmAdapter } = require("@/adapters/llm/anthropic/AnthropicLlmAdapter");
      return new AnthropicLlmAdapter({ apiKey: process.env.ANTHROPIC_API_KEY! });
    }
    default:
      throw new Error(`Unknown LLM provider: ${provider}`);
  }
}
```

Same pattern repeats for embeddings, repository, email, storage, auth.

---

## 5. LLM Fallback Strategy

The agent orchestrator handles fallback transparently:

```ts
// src/core/agent/AgentOrchestrator.ts (sketch)

async function callLlmWithFallback(options: CompletionOptions): Promise<LlmResponse> {
  const { llm, llmFallback } = getContainer();
  try {
    return await llm.complete(options);
  } catch (err) {
    log.warn(`Primary LLM ${llm.name} failed:`, err);
    if (!llmFallback) throw err;
    log.info(`Falling back to ${llmFallback.name}`);
    return await llmFallback.complete(options);
  }
}
```

Rate limit errors and 5xx errors trigger fallback. 4xx (bad request) does not — that's a code bug.

---

## 6. Configuration Matrix

Different deployment profiles can be set entirely through environment variables:

| Profile                | LLM       | Embeddings | DB       | Email  | Storage  | Hosting          |
| ---------------------- | --------- | ---------- | -------- | ------ | -------- | ---------------- |
| **default v1**         | gemini    | gemini     | supabase | resend | supabase | vercel           |
| **all-Anthropic**      | anthropic | openai     | supabase | resend | supabase | vercel           |
| **fully local dev**    | ollama    | gemini\*   | supabase | brevo  | supabase | localhost        |
| **self-hosted**        | ollama    | ollama     | postgres | brevo  | s3       | docker           |
| **paranoid free tier** | groq      | gemini     | supabase | brevo  | r2       | cloudflare-pages |

\*Ollama doesn't have a strong free embedding model; mixing is acceptable.

---

## 7. Migration Examples

### Swap Gemini → Anthropic Claude

1. Create `src/adapters/llm/anthropic/AnthropicLlmAdapter.ts` implementing `ILlmProvider`.
2. Register it in `createLlm()` factory.
3. Set `LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=...` in env.
4. Restart app. **Zero changes to business logic.**

### Swap Supabase → self-hosted Postgres + Qdrant

1. Create `PostgresRepositoryAdapter` implementing `IRepository` (raw SQL via `pg`).
2. Create `QdrantVectorAdapter` implementing `IVectorStore`.
3. Set `DB_PROVIDER=postgres` and `VECTOR_PROVIDER=qdrant`.
4. Auth and Storage will need separate replacements (e.g., NextAuth + S3).

### Move from Vercel → Cloudflare Pages

1. Build target is already `next build` — works on both.
2. Convert any Vercel-specific code (none in v1; we deliberately avoid `@vercel/*` packages).
3. Set DNS, redeploy. No code changes.

---

## 8. Anti-Patterns To Avoid

These would break the abstraction; reject in code review:

- ❌ Importing `@google/generative-ai` in `src/core/`
- ❌ Adding Supabase-specific filtering syntax in `src/core/` (it must go behind the repo interface)
- ❌ Returning vendor-typed objects from adapters (always map to domain types)
- ❌ Conditionals in core code like `if (provider === 'gemini') { ... }`
- ❌ Using `process.env.GEMINI_API_KEY` outside adapter or factory layers
- ❌ Coupling DB transactions across multiple repositories without an explicit `UnitOfWork` pattern

---

## 9. Cost of Abstraction (Honest Take)

| Cost                                          | Benefit                                                   |
| --------------------------------------------- | --------------------------------------------------------- |
| ~15% more code upfront                        | Vendor independence forever                               |
| One more layer to think through               | Trivial to swap providers in production emergencies       |
| Slight learning curve                         | Maps directly to senior-engineer concepts (hexagonal, DI) |
| Risk of over-abstracting (leaky abstractions) | If interface is well-designed, this is contained          |

For a portfolio project this is **net positive** — the abstraction is itself the demonstration of senior-level thinking. For a one-off prototype, it would be overkill.

---

## 10. Validation Checklist

Before merging code, verify:

- [ ] No vendor SDK imports outside `src/adapters/`
- [ ] No `process.env.*` reads outside `src/infrastructure/` (adapters get config via constructor)
- [ ] All `core/` services depend on port interfaces, not concrete classes
- [ ] Each adapter has a matching mock for tests
- [ ] Swapping `LLM_PROVIDER` env var changes behavior end-to-end (manually tested)
