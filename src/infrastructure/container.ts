/**
 * Dependency Injection Container — the composition root.
 *
 * This is the ONE place in the application where concrete implementations
 * are chosen and assembled. Everywhere else depends only on port interfaces.
 *
 * To swap a provider (e.g., Gemini -> Groq, Supabase -> Neon), you change
 * the factory here — never the business logic that consumes the ports.
 *
 * Currently every factory returns a PLACEHOLDER that throws "not implemented".
 * Phase 2 replaces each placeholder with a real adapter. Because consumers
 * depend on interfaces, swapping a placeholder for a real adapter requires
 * NO changes outside this file.
 *
 * Usage:
 *   import { container } from "@/infrastructure/container";
 *   const products = container.productRepository;
 *   await products.findFeatured();
 */

import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";

import type { IRateLimiter } from "@/ports/IRateLimiter";
import { InMemoryRateLimiter } from "@/adapters/rate-limit/memory/InMemoryRateLimiter";

import { LlmLanguageDetector } from "@/adapters/language/llm/LlmLanguageDetector";
import { ToolDispatcher } from "@/core/agent/ToolDispatcher";
import { AgentOrchestrator } from "@/core/agent/AgentOrchestrator";
import type { ILanguageDetector } from "@/ports/ILanguageDetector";

import { SupabaseProductRepository } from "@/adapters/repository/supabase/SupabaseProductRepository";
import type { IEmailProvider } from "@/ports/IEmailProvider";
import type { IStorageProvider } from "@/ports/IStorageProvider";
import type { IAuthProvider } from "@/ports/IAuthProvider";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore } from "@/ports/IVectorStore";
import type { ILlmProvider } from "@/ports/ILlmProvider";
import { SupabaseLeadRepository } from "@/adapters/repository/supabase/SupabaseLeadRepository";
import { SupabaseTicketRepository } from "@/adapters/repository/supabase/SupabaseTicketRepository";
import { SupabaseConversationRepository } from "@/adapters/repository/supabase/SupabaseConversationRepository";
import { logger, type ILogger } from "@/lib/logger";
import { SupabaseVectorAdapter } from "@/adapters/vector/supabase/SupabaseVectorAdapter";
import { GeminiLlmAdapter } from "@/adapters/llm/gemini/GeminiLlmAdapter";
import { GeminiEmbeddingAdapter } from "@/adapters/embedding/gemini/GeminiEmbeddingAdapter";
import { env } from "@/infrastructure/env";
import { GroqLlmAdapter } from "@/adapters/llm/groq/GroqLlmAdapter";
import { MockLlmAdapter } from "@/adapters/llm/mock/MockLlmAdapter";
import { SupabaseAuthAdapter } from "@/adapters/auth/supabase/SupabaseAuthAdapter";
import { SupabaseStorageAdapter } from "@/adapters/storage/supabase/SupabaseStorageAdapter";
import { ResendEmailAdapter } from "@/adapters/email/resend/ResendEmailAdapter";
import { ConsoleEmailAdapter } from "@/adapters/email/console/ConsoleEmailAdapter";
import { ProductService } from "@/core/services/ProductService";
import { SupabaseProductImageRepository } from "@/adapters/repository/supabase/SupabaseProductImageRepository";
import { ProductImageService } from "@/core/services/ProductImageService";
import type { IProductImageRepository } from "@/ports/IRepository";
import { GalleryService } from "@/core/services/GalleryService";
import { SupabaseFaqRepository } from "@/adapters/repository/supabase/SupabaseFaqRepository";
import {
  SupabaseKnowledgeDocRepository,
  SupabaseKnowledgeChunkRepository,
} from "@/adapters/repository/supabase/SupabaseKnowledgeRepository";
import {
  SupabaseCategoryRepository,
  SupabaseReviewRepository,
  SupabaseGalleryRepository,
} from "@/adapters/repository/supabase/SupabaseMiscRepositories";
import type {
  IProductRepository,
  ICategoryRepository,
  IConversationRepository,
  ILeadRepository,
  ITicketRepository,
  IReviewRepository,
  IGalleryRepository,
  IKnowledgeDocRepository,
  IKnowledgeChunkRepository,
  IFaqRepository,
} from "@/ports/IRepository";

import {
  PlaceholderEmailProvider,
  PlaceholderStorageProvider,
  PlaceholderAuthProvider,
  PlaceholderEmbeddingProvider,
  PlaceholderVectorStore,
  PlaceholderLlmProvider,
  PlaceholderProductRepository,
  PlaceholderCategoryRepository,
  PlaceholderConversationRepository,
  PlaceholderLeadRepository,
  PlaceholderTicketRepository,
  PlaceholderReviewRepository,
  PlaceholderGalleryRepository,
  PlaceholderKnowledgeDocRepository,
  PlaceholderKnowledgeChunkRepository,
  PlaceholderFaqRepository,
} from "./factories/placeholders";

/**
 * Model identifiers used by the agent (INF-075).
 * Both are chosen for speed + cost balance. Change here to tune globally.
 *
 *   - Primary:  Gemini 2.5 Flash. Native tool-use, excellent multilingual,
 *               ~500-800 tok/s output. Handles Hinglish natively.
 *   - Fallback: Groq Llama-3.3-70B. Tool-use capable, sub-second first-token,
 *               reached only when the primary hits 429/5xx.
 */
// Groq (Llama-3.3-70B) is primary while Gemini free tier is active.
// Groq has generous free limits and sub-second first-token latency.
// Switch back to gemini-2.5-flash as primary once Gemini billing is enabled.
const AGENT_PRIMARY_MODEL_ID = "llama-3.3-70b-versatile";
const AGENT_FALLBACK_MODEL_ID = "gemini-2.5-flash";

/**
 * The shape of the fully-wired application container.
 * Every dependency the app needs, typed as its port interface.
 */
export interface Container {
  // Observability
  logger: ILogger;

  // AI
  llmProvider: ILlmProvider;
  embeddingProvider: IEmbeddingProvider;
  vectorStore: IVectorStore;

  // Infrastructure
  emailProvider: IEmailProvider;
  storageProvider: IStorageProvider;
  authProvider: IAuthProvider;

  // Repositories
  productImageRepository: IProductImageRepository;
  productRepository: IProductRepository;
  categoryRepository: ICategoryRepository;
  conversationRepository: IConversationRepository;
  leadRepository: ILeadRepository;
  ticketRepository: ITicketRepository;
  reviewRepository: IReviewRepository;
  galleryRepository: IGalleryRepository;
  knowledgeDocRepository: IKnowledgeDocRepository;
  knowledgeChunkRepository: IKnowledgeChunkRepository;
  faqRepository: IFaqRepository;

  // Services (compose multiple ports for higher-level operations)
  productService: ProductService;
  productImageService: ProductImageService;
  galleryService: GalleryService;

  // Agent (INF-071 through INF-075)
  languageDetector: ILanguageDetector;
  toolDispatcher: ToolDispatcher;
  agentOrchestrator: AgentOrchestrator;

  // Rate limiting (INF-077)
  chatRateLimiter: IRateLimiter;
}

// ============================================================================
// FACTORY FUNCTIONS
// Each factory decides which concrete implementation to construct.
// Phase 2: replace the placeholder with the real adapter + provider switching.
// ============================================================================

function createLlmProvider(): ILlmProvider {
  switch (env.LLM_PROVIDER) {
    case "groq":
      return new GroqLlmAdapter(env.GROQ_API_KEY);
    case "mock":
      return new MockLlmAdapter(); // empty script; tests construct their own
    case "gemini":
    default:
      return new GeminiLlmAdapter(env.GEMINI_API_KEY);
  }
}

function createEmbeddingProvider(): IEmbeddingProvider {
  return new GeminiEmbeddingAdapter(env.GEMINI_API_KEY);
}

function createVectorStore(): IVectorStore {
  return new SupabaseVectorAdapter();
}

function createProductImageRepository(): IProductImageRepository {
  return new SupabaseProductImageRepository();
}

function createEmailProvider(): IEmailProvider {
  switch (env.EMAIL_PROVIDER) {
    case "console":
      return new ConsoleEmailAdapter();
    case "resend":
    default:
      return new ResendEmailAdapter(env.RESEND_API_KEY);
  }
}

function createStorageProvider(): IStorageProvider {
  return new SupabaseStorageAdapter();
}

function createAuthProvider(): IAuthProvider {
  return new SupabaseAuthAdapter();
}

function createProductRepository(): IProductRepository {
  return new SupabaseProductRepository();
}

function createCategoryRepository(): ICategoryRepository {
  return new SupabaseCategoryRepository();
}

function createConversationRepository(): IConversationRepository {
  return new SupabaseConversationRepository();
}

function createLeadRepository(): ILeadRepository {
  return new SupabaseLeadRepository();
}

function createTicketRepository(): ITicketRepository {
  return new SupabaseTicketRepository();
}

function createReviewRepository(): IReviewRepository {
  return new SupabaseReviewRepository();
}

function createGalleryRepository(): IGalleryRepository {
  return new SupabaseGalleryRepository();
}

function createKnowledgeDocRepository(): IKnowledgeDocRepository {
  return new SupabaseKnowledgeDocRepository();
}

function createKnowledgeChunkRepository(): IKnowledgeChunkRepository {
  return new SupabaseKnowledgeChunkRepository();
}

function createFaqRepository(): IFaqRepository {
  return new SupabaseFaqRepository();
}

// ---------- Agent factories (INF-071 - INF-075) --------------------------

/**
 * Create the LanguageModel Gemini uses for the agent's chat + tool-use.
 *
 * We use createGoogleGenerativeAI({ apiKey }) rather than the SDK's
 * bare google() factory because the bare factory only auto-reads
 * GOOGLE_GENERATIVE_AI_API_KEY from process.env, and our project
 * standardizes on GEMINI_API_KEY (used by GeminiEmbeddingAdapter and
 * GeminiLlmAdapter). Passing the key explicitly aligns both worlds
 * without duplicating the env variable.
 *
 * TODO(chore): align ai and @ai-sdk/* versions and remove the
 * LanguageModel cast — the runtime shape is compatible; only the
 * TypeScript version tag (V2/V3/V4) differs across packages.
 */
function createPrimaryChatModel(): LanguageModel {
  // Groq is primary while on Gemini free tier.
  // AGENT_PRIMARY_MODEL_ID = "llama-3.3-70b-versatile"
  const key = env.GROQ_API_KEY;
  const groq = createGroq({ apiKey: key });
  return groq(AGENT_PRIMARY_MODEL_ID) as unknown as LanguageModel;
}

/**
 * Chat endpoint rate limiter (INF-077).
 *
 * Sliding window per client IP. Env-configurable via
 * CHAT_RATE_LIMIT_MAX (default 20) and CHAT_RATE_LIMIT_WINDOW_MS
 * (default 60000 ms = 1 minute).
 *
 * Uses an in-memory implementation. On Vercel serverless this means
 * limits are per-instance, not shared. Upgrade path: swap for a
 * Redis-backed adapter behind the same IRateLimiter port with no
 * changes to callers.
 */
function createChatRateLimiter(): IRateLimiter {
  return new InMemoryRateLimiter({
    maxRequests: env.CHAT_RATE_LIMIT_MAX ?? 20,
    windowMs: env.CHAT_RATE_LIMIT_WINDOW_MS ?? 60_000,
  });
}

/**
 * Create the Groq fallback LanguageModel, or null if no key is configured.
 *
 * When the primary Gemini call rejects with a transient error (429, 5xx,
 * timeout), the AgentOrchestrator retries the call on this fallback.
 * If GROQ_API_KEY isn't set, the orchestrator degrades gracefully:
 * both-fail becomes primary-only-fail, and the API route (INF-076)
 * returns a customer-facing "shop is having technical trouble" message.
 *
 * The `env.GROQ_API_KEY` value is already schema-validated. We treat
 * empty string / undefined as "no fallback configured" so a partial
 * environment doesn't crash the container at boot.
 *
 * As with createPrimaryChatModel, we pass the API key explicitly via
 * createGroq({ apiKey }) rather than relying on the SDK's env auto-
 * discovery — more predictable, and consistent with how the rest of
 * our container reads env values.
 */
function createFallbackChatModel(): LanguageModel | null {
  // Gemini is fallback while on free tier.
  // AGENT_FALLBACK_MODEL_ID = "gemini-2.5-flash"
  const key = env.GEMINI_API_KEY;
  if (typeof key !== "string" || key.trim() === "") {
    return null;
  }
  const google = createGoogleGenerativeAI({ apiKey: key });
  return google(AGENT_FALLBACK_MODEL_ID) as unknown as LanguageModel;
}

/**
 * Language detector used by the orchestrator per turn (INF-074).
 * Reuses the primary chat model — Gemini 2.5 Flash is fast enough for
 * classification, and dedicating a separate small model here would add
 * config surface for negligible savings.
 */
function createLanguageDetector(): ILanguageDetector {
  return new LlmLanguageDetector(createPrimaryChatModel());
}

/**
 * Tool dispatcher (INF-073). Wraps the four services the agent's tools
 * need: embeddings for query vectorization, vector store for KB and
 * product search, and the lead / ticket repositories for capture flows.
 */
function createToolDispatcher(
  embeddingProvider: IEmbeddingProvider,
  vectorStore: IVectorStore,
  leadRepository: ILeadRepository,
  ticketRepository: ITicketRepository,
): ToolDispatcher {
  return new ToolDispatcher(embeddingProvider, vectorStore, leadRepository, ticketRepository);
}

/**
 * Agent orchestrator (INF-075). The main request loop — receives a
 * user message, detects language, calls streamText with the system
 * prompt + tools, streams response back. Falls back to Groq on 429/5xx.
 */
function createAgentOrchestrator(
  languageDetector: ILanguageDetector,
  toolDispatcher: ToolDispatcher,
): AgentOrchestrator {
  return new AgentOrchestrator({
    primaryModel: createPrimaryChatModel(),
    fallbackModel: createFallbackChatModel(),
    languageDetector,
    toolDispatcher,
  });
}

// ============================================================================
// CONTAINER ASSEMBLY
// ============================================================================

/**
 * Build the application container by invoking every factory.
 * Called once and cached as the `container` singleton below.
 */
function buildContainer(): Container {
  // Construct primitives first so services and the agent can compose them.
  const productRepository = createProductRepository();
  const productImageRepository = createProductImageRepository();
  const galleryRepository = createGalleryRepository();
  const embeddingProvider = createEmbeddingProvider();
  const vectorStore = createVectorStore();
  const storageProvider = createStorageProvider();
  const leadRepository = createLeadRepository();
  const ticketRepository = createTicketRepository();

  // Agent wiring (INF-071 - INF-075).
  // languageDetector and toolDispatcher are consumed by the orchestrator
  // AND exposed on the container so tests / admin flows can use them
  // directly without going through the orchestrator.
  const languageDetector = createLanguageDetector();
  const toolDispatcher = createToolDispatcher(
    embeddingProvider,
    vectorStore,
    leadRepository,
    ticketRepository,
  );
  const agentOrchestrator = createAgentOrchestrator(languageDetector, toolDispatcher);
  const chatRateLimiter = createChatRateLimiter();

  return {
    logger,
    llmProvider: createLlmProvider(),
    embeddingProvider,
    vectorStore,
    emailProvider: createEmailProvider(),
    // NOTE: uses the storageProvider constructed above rather than a
    // second createStorageProvider() call so services and the container
    // reference the same instance.
    storageProvider,
    authProvider: createAuthProvider(),
    productRepository,
    productImageRepository,
    categoryRepository: createCategoryRepository(),
    conversationRepository: createConversationRepository(),
    leadRepository,
    ticketRepository,
    reviewRepository: createReviewRepository(),
    galleryRepository,
    knowledgeDocRepository: createKnowledgeDocRepository(),
    knowledgeChunkRepository: createKnowledgeChunkRepository(),
    faqRepository: createFaqRepository(),

    // Services compose the primitives constructed above.
    productService: new ProductService(productRepository, embeddingProvider, vectorStore),
    productImageService: new ProductImageService(productImageRepository, storageProvider),
    galleryService: new GalleryService(galleryRepository, storageProvider),

    // Agent
    languageDetector,
    toolDispatcher,
    agentOrchestrator,

    // Rate Limiting
    chatRateLimiter,
  };
}

/**
 * The application container singleton.
 * Import this to access any dependency.
 */
export const container: Container = buildContainer();
