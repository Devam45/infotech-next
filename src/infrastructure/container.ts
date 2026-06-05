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

// ============================================================================
// CONTAINER ASSEMBLY
// ============================================================================

/**
 * Build the application container by invoking every factory.
 * Called once and cached as the `container` singleton below.
 */
function buildContainer(): Container {
  // Construct primitives first so services can compose them.
  const productRepository = createProductRepository();
  const productImageRepository = createProductImageRepository();
  const galleryRepository = createGalleryRepository();
  const embeddingProvider = createEmbeddingProvider();
  const vectorStore = createVectorStore();
  const storageProvider = createStorageProvider();

  return {
    logger,
    llmProvider: createLlmProvider(),
    embeddingProvider,
    vectorStore,
    emailProvider: createEmailProvider(),
    storageProvider: createStorageProvider(),
    authProvider: createAuthProvider(),
    productRepository,
    productImageRepository,
    categoryRepository: createCategoryRepository(),
    conversationRepository: createConversationRepository(),
    leadRepository: createLeadRepository(),
    ticketRepository: createTicketRepository(),
    reviewRepository: createReviewRepository(),
    galleryRepository: createGalleryRepository(),
    knowledgeDocRepository: createKnowledgeDocRepository(),
    knowledgeChunkRepository: createKnowledgeChunkRepository(),
    faqRepository: createFaqRepository(),

    // Services compose the primitives constructed above.
    productService: new ProductService(productRepository, embeddingProvider, vectorStore),
    productImageService: new ProductImageService(productImageRepository, storageProvider),
    galleryService: new GalleryService(galleryRepository, storageProvider),
  };
}

/**
 * The application container singleton.
 * Import this to access any dependency.
 */
export const container: Container = buildContainer();
