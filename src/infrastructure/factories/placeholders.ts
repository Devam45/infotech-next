/**
 * Placeholder adapter implementations.
 *
 * These satisfy the port interfaces so the container compiles and wires
 * up end-to-end, but every method throws "not implemented". They are
 * replaced by real adapters in Phase 2 (Gemini, Supabase, Resend, etc.).
 *
 * This lets us build and test the dependency-injection skeleton now,
 * before writing the complex vendor integrations.
 */

import type { IEmailProvider } from "@/ports/IEmailProvider";
import type { IStorageProvider } from "@/ports/IStorageProvider";
import type { IAuthProvider } from "@/ports/IAuthProvider";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore } from "@/ports/IVectorStore";
import type { ILlmProvider } from "@/ports/ILlmProvider";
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

/**
 * Throws a consistent "not implemented" error.
 * @param what - Description of the unimplemented operation
 */
function notImplemented(what: string): never {
  throw new Error(
    `[Placeholder] ${what} is not implemented yet. ` + `Real adapter lands in Phase 2.`,
  );
}

// ---------- Email ----------

export class PlaceholderEmailProvider implements IEmailProvider {
  send(): never {
    notImplemented("IEmailProvider.send");
  }
}

// ---------- Storage ----------

export class PlaceholderStorageProvider implements IStorageProvider {
  upload(): never {
    notImplemented("IStorageProvider.upload");
  }
  getPublicUrl(): never {
    notImplemented("IStorageProvider.getPublicUrl");
  }
  delete(): never {
    notImplemented("IStorageProvider.delete");
  }
  list(): never {
    notImplemented("IStorageProvider.list");
  }
}

// ---------- Auth ----------

export class PlaceholderAuthProvider implements IAuthProvider {
  signIn(): never {
    notImplemented("IAuthProvider.signIn");
  }
  signOut(): never {
    notImplemented("IAuthProvider.signOut");
  }
  getSession(): never {
    notImplemented("IAuthProvider.getSession");
  }
  getCurrentUser(): never {
    notImplemented("IAuthProvider.getCurrentUser");
  }
}

// ---------- Embedding ----------

export class PlaceholderEmbeddingProvider implements IEmbeddingProvider {
  embed(): never {
    notImplemented("IEmbeddingProvider.embed");
  }
  embedBatch(): never {
    notImplemented("IEmbeddingProvider.embedBatch");
  }
  getDimensions(): number {
    // Gemini text-embedding-004 dimensionality — safe to return statically.
    return 768;
  }
}

// ---------- Vector store ----------

export class PlaceholderVectorStore implements IVectorStore {
  upsert(): never {
    notImplemented("IVectorStore.upsert");
  }
  upsertBatch(): never {
    notImplemented("IVectorStore.upsertBatch");
  }
  search(): never {
    notImplemented("IVectorStore.search");
  }
  delete(): never {
    notImplemented("IVectorStore.delete");
  }
}

// ---------- LLM ----------

export class PlaceholderLlmProvider implements ILlmProvider {
  complete(): never {
    notImplemented("ILlmProvider.complete");
  }
  getModelName(): string {
    return "placeholder-model";
  }
}

// ---------- Repositories ----------
// Each repository placeholder implements its full interface.

export class PlaceholderProductRepository implements IProductRepository {
  findById(): never {
    notImplemented("IProductRepository.findById");
  }
  delete(): never {
    notImplemented("IProductRepository.delete");
  }
  find(): never {
    notImplemented("IProductRepository.find");
  }
  count(): never {
    notImplemented("IProductRepository.count");
  }
  findFeatured(): never {
    notImplemented("IProductRepository.findFeatured");
  }
  findByCategory(): never {
    notImplemented("IProductRepository.findByCategory");
  }
  findDistinctBrands(): never {
    notImplemented("IProductRepository.findDistinctBrands");
  }
  create(): never {
    notImplemented("IProductRepository.create");
  }
  update(): never {
    notImplemented("IProductRepository.update");
  }
  bulkToggleStock(): never {
    notImplemented("IProductRepository.bulkToggleStock");
  }
}

import type { IProductImageRepository } from "@/ports/IRepository";

// ... after PlaceholderProductRepository ...

export class PlaceholderProductImageRepository implements IProductImageRepository {
  findById(): never {
    notImplemented("IProductImageRepository.findById");
  }
  delete(): never {
    notImplemented("IProductImageRepository.delete");
  }
  findByProductId(): never {
    notImplemented("IProductImageRepository.findByProductId");
  }
  create(): never {
    notImplemented("IProductImageRepository.create");
  }
}

export class PlaceholderCategoryRepository implements ICategoryRepository {
  findById(): never {
    notImplemented("ICategoryRepository.findById");
  }
  delete(): never {
    notImplemented("ICategoryRepository.delete");
  }
  findAllActive(): never {
    notImplemented("ICategoryRepository.findAllActive");
  }
  findBySlug(): never {
    notImplemented("ICategoryRepository.findBySlug");
  }
}

export class PlaceholderConversationRepository implements IConversationRepository {
  findById(): never {
    notImplemented("IConversationRepository.findById");
  }
  delete(): never {
    notImplemented("IConversationRepository.delete");
  }
  findBySessionId(): never {
    notImplemented("IConversationRepository.findBySessionId");
  }
  create(): never {
    notImplemented("IConversationRepository.create");
  }
  appendMessages(): never {
    notImplemented("IConversationRepository.appendMessages");
  }
}

export class PlaceholderLeadRepository implements ILeadRepository {
  findById(): never {
    notImplemented("ILeadRepository.findById");
  }
  delete(): never {
    notImplemented("ILeadRepository.delete");
  }
  findByStatus(): never {
    notImplemented("ILeadRepository.findByStatus");
  }
  findRecentByPhone(): never {
    notImplemented("ILeadRepository.findRecentByPhone");
  }
  create(): never {
    notImplemented("ILeadRepository.create");
  }
  update(): never {
    notImplemented("ILeadRepository.update");
  }
}

export class PlaceholderTicketRepository implements ITicketRepository {
  findById(): never {
    notImplemented("ITicketRepository.findById");
  }
  delete(): never {
    notImplemented("ITicketRepository.delete");
  }
  findByStatus(): never {
    notImplemented("ITicketRepository.findByStatus");
  }
  findOpenByDeviceType(): never {
    notImplemented("ITicketRepository.findOpenByDeviceType");
  }
  create(): never {
    notImplemented("ITicketRepository.create");
  }
  update(): never {
    notImplemented("ITicketRepository.update");
  }
}

export class PlaceholderReviewRepository implements IReviewRepository {
  findById(): never {
    notImplemented("IReviewRepository.findById");
  }
  delete(): never {
    notImplemented("IReviewRepository.delete");
  }
  findFeatured(): never {
    notImplemented("IReviewRepository.findFeatured");
  }
  findAllApproved(): never {
    notImplemented("IReviewRepository.findAllApproved");
  }
  findPending(): never {
    notImplemented("IReviewRepository.findPending");
  }
  findAll(): never {
    notImplemented("IReviewRepository.findAll");
  }
  create(): never {
    notImplemented("IReviewRepository.create");
  }
  update(): never {
    notImplemented("IReviewRepository.update");
  }
}

export class PlaceholderGalleryRepository implements IGalleryRepository {
  findById(): never {
    notImplemented("IGalleryRepository.findById");
  }
  delete(): never {
    notImplemented("IGalleryRepository.delete");
  }
  findAllPublished(): never {
    notImplemented("IGalleryRepository.findAllPublished");
  }
  findAll(): never {
    notImplemented("IGalleryRepository.findAll");
  }
  create(): never {
    notImplemented("IGalleryRepository.create");
  }
  update(): never {
    notImplemented("IGalleryRepository.update");
  }
}

export class PlaceholderKnowledgeDocRepository implements IKnowledgeDocRepository {
  findById(): never {
    notImplemented("IKnowledgeDocRepository.findById");
  }
  delete(): never {
    notImplemented("IKnowledgeDocRepository.delete");
  }
  findBySourcePath(): never {
    notImplemented("IKnowledgeDocRepository.findBySourcePath");
  }
  findAll(): never {
    notImplemented("IKnowledgeDocRepository.findAll");
  }
  create(): never {
    notImplemented("IKnowledgeDocRepository.create");
  }
  update(): never {
    notImplemented("IKnowledgeDocRepository.update");
  }
}

export class PlaceholderKnowledgeChunkRepository implements IKnowledgeChunkRepository {
  findById(): never {
    notImplemented("IKnowledgeChunkRepository.findById");
  }
  delete(): never {
    notImplemented("IKnowledgeChunkRepository.delete");
  }
  findByDocId(): never {
    notImplemented("IKnowledgeChunkRepository.findByDocId");
  }
  createBatch(): never {
    notImplemented("IKnowledgeChunkRepository.createBatch");
  }
  deleteByDocId(): never {
    notImplemented("IKnowledgeChunkRepository.deleteByDocId");
  }
}

export class PlaceholderFaqRepository implements IFaqRepository {
  findById(): never {
    notImplemented("IFaqRepository.findById");
  }
  delete(): never {
    notImplemented("IFaqRepository.delete");
  }
  findAllPublished(): never {
    notImplemented("IFaqRepository.findAllPublished");
  }
  findAll(): never {
    notImplemented("IFaqRepository.findAll");
  }
  getMaxSortOrderInCategory(): never {
    notImplemented("IFaqRepository.getMaxSortOrderInCategory");
  }
  create(): never {
    notImplemented("IFaqRepository.create");
  }
  update(): never {
    notImplemented("IFaqRepository.update");
  }
}
