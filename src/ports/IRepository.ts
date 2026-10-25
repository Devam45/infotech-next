/**
 * Port for database operations.
 *
 * This file contains:
 *   1. The generic base IRepository<T> with universal methods (findById, delete)
 *   2. Per-entity repository interfaces that extend the base with entity-specific
 *      methods (e.g., IProductRepository.findFeatured)
 *
 * Implementations:
 * - SupabaseProductRepository, SupabaseLeadRepository, etc. (default)
 * - InMemory{Entity}Repository (used in unit tests)
 *
 * Design notes:
 * - We chose per-entity repositories over a single generic IRepository<T> because
 *   each entity has unique query needs (e.g., products need semanticSearch,
 *   leads need findByPhone). Generic findMany(filter) would either be too weak
 *   or grow into hard-to-maintain conditional types.
 * - Each repo has its own narrow language while sharing the universal
 *   findById/delete via inheritance.
 * - Entity types are imported from @/core/domain (defined in INF-021).
 *
 * Used by:
 * - All core services (InventoryService, LeadService, TicketService, etc.)
 */

import type {
  Product,
  ProductInput,
  ProductFilter,
  ProductImage,
  ProductImageInput,
  Category,
  Conversation,
  ConversationInput,
  Lead,
  LeadInput,
  LeadStatus,
  Ticket,
  TicketInput,
  TicketStatus,
  DeviceType,
  Review,
  ReviewInput,
  GalleryItem,
  GalleryItemInput,
  KnowledgeDoc,
  KnowledgeDocInput,
  KnowledgeChunk,
  KnowledgeChunkInput,
  FaqEntry,
  FaqEntryInput,
  ShopSettings,
  ShopSettingsInput,
  FaqCategoryId,
} from "./types";

/**
 * Base repository interface — methods common to ALL entities.
 * Each entity-specific repository extends this with its own query methods.
 *
 * @typeParam T - The entity type this repository manages
 */
export interface IRepository<T> {
  /**
   * Find a single entity by its primary key.
   *
   * @param id - The entity's UUID
   * @returns The entity if found, null if not found
   * @throws ExternalServiceError if the database is unavailable
   */
  findById(id: string): Promise<T | null>;

  /**
   * Delete an entity by its primary key.
   * Idempotent — does not throw if the entity does not exist.
   *
   * @param id - The entity's UUID
   * @throws ExternalServiceError if the database is unavailable
   */
  delete(id: string): Promise<void>;
}

// ============================================================================
// PRODUCTS
// ============================================================================

/**
 * Repository for the products catalog.
 *
 * Products are the most query-heavy entity:
 *  - Browsable in the public inventory page
 *  - Searched semantically by the AI agent
 *  - Filtered by category, brand, stock status
 *  - Managed by the owner via the admin dashboard
 */
export interface IProductRepository extends IRepository<Product> {
  /**
   * List products matching filter criteria, with pagination.
   * Used by the public inventory page.
   *
   * @param filter - Filter criteria (all optional — empty filter returns all active)
   * @returns Array of matching products (default order: newest first)
   */
  find(filter: ProductFilter): Promise<Product[]>;

  /**
   * Count products matching filter criteria (without pagination).
   * Used to compute total pages for the admin list view.
   *
   * @param filter - Same filter shape as find(); limit/offset are ignored
   * @returns Total number of matching products
   */
  count(filter: ProductFilter): Promise<number>;

  /**
   * List products marked as featured (homepage carousel).
   *
   * @param limit - Maximum number to return (default: 6)
   */

  findFeatured(limit?: number): Promise<Product[]>;

  /**
   * Active products by id, returned in the same order as `ids`
   * (missing or inactive ids are skipped).
   */
  findByIds(ids: string[]): Promise<Product[]>;

  /**
   * Active products most similar in meaning to the given one, using the
   * stored embeddings (most similar first).
   */
  findSimilar(productId: string, limit: number): Promise<Product[]>;

  /**
   * Find products in a specific category.
   *
   * @param categoryId - Category UUID
   * @param limit - Maximum to return (default: 50)
   */
  findByCategory(categoryId: string, limit?: number): Promise<Product[]>;

  /**
   * Create a new product.
   * Embedding generation happens in a separate step (caller's responsibility).
   *
   * @param data - Product fields (id and timestamps auto-generated)
   * @returns The created product including its new id
   * @throws ValidationError if data fails schema validation
   */
  create(data: ProductInput): Promise<Product>;

  /**
   * Get the unique list of brands across all active products.
   * Used to populate the brand filter dropdown on the public inventory page.
   * Returns sorted alphabetical, lowercased duplicates merged.
   *
   * @returns Array of distinct brand strings; empty if no products have a brand
   */
  findDistinctBrands(): Promise<string[]>;

  /**
   * Update an existing product.
   *
   * @param id - Product UUID
   * @param patch - Fields to update (omit fields that should remain unchanged)
   * @returns The updated product
   * @throws NotFoundError if the product does not exist
   */
  update(id: string, patch: Partial<ProductInput>): Promise<Product>;

  /**
   * Toggle the in-stock status of multiple products at once.
   * Used by the admin "bulk stock toggle" feature.
   *
   * @param ids - Array of product UUIDs
   * @param inStock - New stock status to apply to all
   * @returns Count of products updated
   */
  bulkToggleStock(ids: string[], inStock: boolean): Promise<number>;
}

// ============================================================================
// PRODUCT IMAGES
// ============================================================================

/**
 * Repository for product images. Each row references a file in the
 * product-images storage bucket via storage_path.
 *
 * Image bytes live in storage; this table is the metadata + ordering.
 */
export interface IProductImageRepository extends IRepository<ProductImage> {
  /**
   * Find all images for a product, ordered by sort_order then created_at.
   */
  findByProductId(productId: string): Promise<ProductImage[]>;

  /**
   * All images for several products in one query, ordered by sort_order.
   * Used to decorate search results and listings without N+1 lookups.
   */
  findByProductIds(productIds: string[]): Promise<ProductImage[]>;

  /**
   * Create a new image row.
   */
  create(data: ProductImageInput): Promise<ProductImage>;
}

// ============================================================================
// CATEGORIES
// ============================================================================

/**
 * Repository for product categories.
 * Lightweight — categories rarely change.
 */
export interface ICategoryRepository extends IRepository<Category> {
  /**
   * List all active categories, ordered by display order.
   */
  findAllActive(): Promise<Category[]>;

  /**
   * Find a category by its URL slug.
   *
   * @param slug - URL-friendly identifier (e.g., "laptops")
   */
  findBySlug(slug: string): Promise<Category | null>;
}

// ============================================================================
// CONVERSATIONS
// ============================================================================

/**
 * Repository for chat conversations.
 * Each conversation is the full message history of a single chat session.
 */
export interface IConversationRepository extends IRepository<Conversation> {
  /**
   * Find a conversation by its session ID (set by the chat widget).
   *
   * @param sessionId - The browser-side session identifier
   */
  findBySessionId(sessionId: string): Promise<Conversation | null>;

  /**
   * Create a new conversation row.
   */
  create(data: ConversationInput): Promise<Conversation>;

  /**
   * Append messages to an existing conversation.
   * Atomic — either all messages are appended or none.
   *
   * @param id - Conversation UUID
   * @param messages - Messages to append (as JSON; structure defined by core)
   */
  appendMessages(id: string, messages: unknown[]): Promise<Conversation>;

  /**
   * Update conversation fields — used to replace the transcript with the
   * canonical history after each turn and to attach customer details.
   */
  update(id: string, patch: Partial<ConversationInput>): Promise<Conversation>;

  /** Most recent conversations first, for the admin transcripts browser. */
  findRecent(limit: number, offset: number): Promise<Conversation[]>;
}

// ============================================================================
// LEADS
// ============================================================================

/**
 * Repository for sales leads (customer buying-intent captures).
 */
export interface ILeadRepository extends IRepository<Lead> {
  /**
   * Find leads filtered by status.
   * Used by the admin inbox to show "new" leads at the top.
   */
  findByStatus(status: LeadStatus): Promise<Lead[]>;

  /**
   * Admin inbox search: leads in the given statuses, newest first,
   * optionally narrowed to a customer name or phone number.
   */
  search(filter: { statuses: LeadStatus[]; query?: string; limit: number }): Promise<Lead[]>;

  /**
   * Find the most recent lead for a phone number, if any.
   * Used to deduplicate when a customer messages multiple times.
   *
   * @param phone - Customer phone number (E.164 normalized)
   */
  findRecentByPhone(phone: string): Promise<Lead | null>;

  /**
   * Create a new lead.
   */
  create(data: LeadInput): Promise<Lead>;

  /**
   * Update a lead's status and add owner notes.
   *
   * @param id - Lead UUID
   * @param patch - Fields to update
   */
  update(id: string, patch: Partial<LeadInput>): Promise<Lead>;
}

// ============================================================================
// TICKETS
// ============================================================================

/**
 * Repository for repair/installation tickets.
 */
export interface ITicketRepository extends IRepository<Ticket> {
  /**
   * Find tickets filtered by status.
   */
  findByStatus(status: TicketStatus): Promise<Ticket[]>;

  /** Admin inbox search; see ILeadRepository.search. */
  search(filter: { statuses: TicketStatus[]; query?: string; limit: number }): Promise<Ticket[]>;

  /**
   * Find open tickets for a specific device type.
   * Used in admin filters ("show me all open CCTV jobs").
   *
   * @param deviceType - One of: laptop, desktop, printer, cctv
   */
  findOpenByDeviceType(deviceType: DeviceType): Promise<Ticket[]>;

  /**
   * Create a new ticket.
   */
  create(data: TicketInput): Promise<Ticket>;

  /**
   * Update ticket fields.
   */
  update(id: string, patch: Partial<TicketInput>): Promise<Ticket>;
}

// ============================================================================
// REVIEWS
// ============================================================================

/**
 * Repository for customer reviews (with owner moderation).
 */
export interface IReviewRepository extends IRepository<Review> {
  /**
   * Get reviews that are approved AND featured (for homepage carousel).
   */
  findFeatured(limit?: number): Promise<Review[]>;

  /**
   * Get all approved reviews (for the full reviews page).
   */
  findAllApproved(): Promise<Review[]>;

  /**
   * Get reviews pending moderation (admin queue).
   */
  findPending(): Promise<Review[]>;

  /**
   * Get ALL reviews regardless of moderation state (admin "All" tab).
   * Ordered newest-first. The public API uses findAllApproved or
   * findFeatured — never this method.
   */
  findAll(): Promise<Review[]>;

  /**
   * Create a new review (starts as pending).
   */
  create(data: ReviewInput): Promise<Review>;

  /**
   * Update moderation fields (is_approved, is_featured) and content.
   */
  update(id: string, patch: Partial<ReviewInput>): Promise<Review>;
}

// ============================================================================
// REPAIR GALLERY
// ============================================================================

/**
 * Repository for the before/after repair gallery.
 */
export interface IGalleryRepository extends IRepository<GalleryItem> {
  /**
   * Get published gallery items in display order.
   */
  findAllPublished(): Promise<GalleryItem[]>;

  /**
   * Get ALL gallery items (published + unpublished) in display order.
   * Used by the admin gallery page so the owner can see and toggle
   * unpublished items.
   */
  findAll(): Promise<GalleryItem[]>;

  /**
   * Create a new gallery item.
   */
  create(data: GalleryItemInput): Promise<GalleryItem>;

  /**
   * Update gallery item fields.
   */
  update(id: string, patch: Partial<GalleryItemInput>): Promise<GalleryItem>;
}

// ============================================================================
// KNOWLEDGE BASE
// ============================================================================

/**
 * Repository for knowledge base documents (the source markdown files).
 */
export interface IKnowledgeDocRepository extends IRepository<KnowledgeDoc> {
  /**
   * Find a document by its source path (idempotent re-ingestion).
   *
   * @param sourcePath - Relative path to source file (e.g., "en/policies/return-policy.md")
   */
  findBySourcePath(sourcePath: string): Promise<KnowledgeDoc | null>;

  /**
   * List all docs (used by ingestion script to compare against filesystem).
   */
  findAll(): Promise<KnowledgeDoc[]>;

  /**
   * Create a new document record.
   */
  create(data: KnowledgeDocInput): Promise<KnowledgeDoc>;

  /**
   * Update document metadata.
   */
  update(id: string, patch: Partial<KnowledgeDocInput>): Promise<KnowledgeDoc>;
}

/**
 * Repository for knowledge base chunks (embedded, searchable pieces).
 *
 * Note: Semantic search of chunks goes through IVectorStore, not here.
 * This repository handles structured CRUD of chunk records.
 */
export interface IKnowledgeChunkRepository extends IRepository<KnowledgeChunk> {
  /**
   * Get all chunks belonging to a document.
   * Used when re-embedding a doc or showing source citations.
   */
  findByDocId(docId: string): Promise<KnowledgeChunk[]>;

  /**
   * Bulk-insert chunks for a freshly ingested document.
   * Atomic — either all chunks are inserted or none.
   */
  createBatch(chunks: KnowledgeChunkInput[]): Promise<KnowledgeChunk[]>;

  /**
   * Delete all chunks for a document (used before re-ingesting).
   *
   * @param docId - Parent document UUID
   * @returns Count of chunks deleted
   */
  deleteByDocId(docId: string): Promise<number>;
}

// ============================================================================
// FAQS
// ============================================================================

/**
 * Repository for the customer-facing FAQ.
 *
 * FAQs are categorized (hours, repairs, products, cctv, payments) and
 * owner-editable via the /admin/faq dashboard. The public /faq route
 * renders only published items; the admin route can see and toggle
 * unpublished ones.
 *
 * Categories are fixed at the application level (matching the icon +
 * label lookup in faq-data.ts). The database CHECK constraint enforces
 * this at the data layer too. Adding a new category requires a code
 * change in both places — a deliberate trade-off for simpler admin UX.
 */
export interface IFaqRepository extends IRepository<FaqEntry> {
  /**
   * Get published FAQs across all categories, ordered by category then
   * sort_order. Used by the public /faq route.
   *
   * @returns Array of published FAQ entries; empty if none published yet
   */
  findAllPublished(): Promise<FaqEntry[]>;

  /**
   * Get ALL FAQs regardless of publish state, ordered by category then
   * sort_order. Used by the admin /admin/faq page so the owner can see
   * and toggle unpublished entries.
   *
   * @returns Array of all FAQ entries; empty if the table is empty
   */
  findAll(): Promise<FaqEntry[]>;

  /**
   * Returns the highest sort_order value within a category, or 0 if the
   * category has no entries yet. The admin create-form uses this to
   * default new entries to the end of their category (max + 1).
   *
   * @param category - One of the 5 fixed category IDs
   * @returns Highest sort_order in that category, or 0 if empty
   */
  getMaxSortOrderInCategory(category: FaqCategoryId): Promise<number>;

  /**
   * Create a new FAQ entry. Caller is responsible for choosing a
   * sort_order (typically via getMaxSortOrderInCategory + 1).
   *
   * @param data - FAQ fields (id and timestamps auto-generated)
   * @returns The created FAQ including its new id
   * @throws ValidationError if data fails schema validation
   */
  create(data: FaqEntryInput): Promise<FaqEntry>;

  /**
   * Update an existing FAQ entry. Used to edit question/answer text,
   * change category, reorder via sort_order, or toggle is_published.
   *
   * @param id - FAQ UUID
   * @param patch - Fields to update (omit fields that should remain unchanged)
   * @returns The updated FAQ entry
   * @throws NotFoundError if the entry does not exist
   */
  update(id: string, patch: Partial<FaqEntryInput>): Promise<FaqEntry>;
}

// ============================================================================
// SHOP SETTINGS
// ============================================================================

/**
 * Repository for the single-row shop settings record.
 */
export interface IShopSettingsRepository {
  /**
   * Load the settings row.
   * @throws NotFoundError if the row has not been seeded (run migration 0004)
   */
  get(): Promise<ShopSettings>;

  /** Replace the editable fields; returns the stored row. */
  update(input: ShopSettingsInput): Promise<ShopSettings>;
}
