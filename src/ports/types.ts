/**
 * Shared types referenced by port interfaces.
 *
 * These are minimal, vendor-agnostic type definitions for the entities
 * that flow through repository interfaces. They define the SHAPE that
 * adapters must produce and consumers can rely on.
 *
 * In INF-021 we will add Zod schemas in src/core/domain/ for RUNTIME
 * validation and business rules. Those schemas will produce these
 * same types via z.infer<>. For now, these structural types are
 * enough for the port interfaces to compile.
 *
 * Why these live in src/ports/ (not src/core/domain/):
 * Ports must be self-contained per our hexagonal boundaries. The
 * types that flow through a port are part of the port contract,
 * so they live alongside the interfaces that use them.
 */

import type { EmbeddingVector } from "./IEmbeddingProvider";

// ---------- shared primitives ----------

export type UUID = string;
export type ISODateString = string;

// ---------- product ----------

export interface Product {
  id: UUID;
  category_id: UUID | null;
  name: string;
  brand: string | null;
  model: string | null;
  specs: Record<string, unknown>;
  description: string | null;
  price_min: number | null;
  price_max: number | null;
  quantity: number;
  condition: "new" | "refurbished";
  is_featured: boolean;
  is_active: boolean;
  embedding_text: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type ProductInput = Omit<Product, "id" | "created_at" | "updated_at">;

// ---------- product image ----------

export interface ProductImage {
  id: UUID;
  product_id: UUID;
  storage_path: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
  created_at: ISODateString;
}

export type ProductImageInput = Omit<ProductImage, "id" | "created_at">;

export interface ProductFilter {
  category_id?: UUID;
  brand?: string;
  condition?: "new" | "refurbished";
  is_active?: boolean;
  is_featured?: boolean;
  in_stock?: boolean;
  price_min?: number;
  price_max?: number;
  search?: string; // ← NEW: case-insensitive substring across name/brand/model
  limit?: number;
  offset?: number;
}

// ---------- category ----------

export interface Category {
  id: UUID;
  name: string;
  slug: string;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
}

// ---------- conversation ----------

export interface Conversation {
  id: UUID;
  session_id: string;
  messages: unknown[];
  language: "en" | "hi" | "mr";
  detected_intent: string | null;
  message_count: number;
  customer_name: string | null;
  customer_phone: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type ConversationInput = Omit<Conversation, "id" | "created_at" | "updated_at">;

// ---------- lead ----------

export type LeadStatus = "new" | "contacted" | "qualified" | "lost" | "won";

export interface Lead {
  id: UUID;
  conversation_id: UUID | null;
  suggested_product_id: UUID | null;
  customer_name: string;
  customer_phone: string;
  intent: string;
  requirements: Record<string, unknown>;
  notes: string | null;
  owner_notes: string | null;
  status: LeadStatus;
  /** Which consent notice the customer saw when sharing their details (DPDP). */
  consent_notice_version?: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type LeadInput = Omit<Lead, "id" | "created_at" | "updated_at">;

// ---------- ticket ----------

export type DeviceType = "laptop" | "desktop" | "printer" | "cctv";
export type TicketStatus = "new" | "in_progress" | "completed" | "cancelled";

export interface Ticket {
  id: UUID;
  conversation_id: UUID | null;
  customer_name: string;
  customer_phone: string;
  device_type: DeviceType;
  brand_model: string | null;
  problem_description: string;
  urgency: "low" | "medium" | "high";
  estimated_price_min: number | null;
  estimated_price_max: number | null;
  preferred_time: string | null;
  is_installation: boolean;
  status: TicketStatus;
  owner_notes: string | null;
  /** Which consent notice the customer saw when sharing their details (DPDP). */
  consent_notice_version?: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type TicketInput = Omit<Ticket, "id" | "created_at" | "updated_at">;

// ---------- review ----------

export interface Review {
  id: UUID;
  customer_name: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  is_approved: boolean;
  is_featured: boolean;
  created_at: ISODateString;
}

export type ReviewInput = Omit<Review, "id" | "created_at">;

// ---------- gallery item ----------

export interface GalleryItem {
  id: UUID;
  title: string;
  description: string | null;
  device_type: DeviceType;
  before_image_path: string;
  after_image_path: string;
  is_published: boolean;
  sort_order: number;
  created_at: ISODateString;
}

export type GalleryItemInput = Omit<GalleryItem, "id" | "created_at">;

// ---------- knowledge base ----------

/**
 * A knowledge-base source document (one markdown file = one row).
 *
 * `content_hash` is a SHA-256 hex digest of the document body (added in
 * migration 0003 to support idempotent re-ingestion). The ingestion
 * script (INF-069) compares the on-disk file's hash against this value
 * and skips re-chunking + re-embedding when they match. Nullable
 * because pre-migration rows have no hash; the script treats null as
 * "mismatch, re-embed" which is the safe default.
 */
export interface KnowledgeDoc {
  id: UUID;
  title: string;
  category: string;
  language: "en" | "hi" | "mr";
  source_path: string;
  content_hash: string | null;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type KnowledgeDocInput = Omit<KnowledgeDoc, "id" | "created_at" | "updated_at">;

/**
 * A single embeddable, retrievable piece of a knowledge-base document.
 *
 * Note: the actual 768-dim vector is intentionally NOT on this read
 * type. Reading vectors back to application code is wasteful — 768
 * floats per chunk would balloon any list query — and the vectors
 * are queried via the SQL RPC `search_knowledge`, never by direct
 * row reads. This mirrors the convention used by Product (which
 * also omits its `embedding` column from the application type).
 */
export interface KnowledgeChunk {
  id: UUID;
  doc_id: UUID;
  chunk_index: number;
  content: string;
  token_count: number;
  created_at: ISODateString;
}

/**
 * Input shape for inserting a knowledge chunk.
 *
 * `embedding` is optional at the type level (the DB column is also
 * nullable) but the ingestion script always provides one — chunks
 * inserted without an embedding are silently excluded from
 * `search_knowledge` retrieval, which would defeat the point of
 * ingesting them. The KnowledgeIngestionService (INF-069) enforces
 * this invariant at runtime with a defensive check before insert.
 */
export type KnowledgeChunkInput = Omit<KnowledgeChunk, "id" | "created_at"> & {
  embedding?: EmbeddingVector;
};

// ---------- faq ----------

export type FaqCategoryId = "hours" | "repairs" | "products" | "cctv" | "payments";

export const FAQ_CATEGORY_IDS: readonly FaqCategoryId[] = [
  "hours",
  "repairs",
  "products",
  "cctv",
  "payments",
] as const;

export interface FaqEntry {
  id: UUID;
  category: FaqCategoryId;
  question: string;
  answer: string;
  sort_order: number;
  is_published: boolean;
  created_at: ISODateString;
  updated_at: ISODateString;
}

export type FaqEntryInput = Omit<FaqEntry, "id" | "created_at" | "updated_at">;

// ---------- shop settings ----------

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export const WEEKDAYS: readonly Weekday[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;

/** One opening window in 24h "HH:MM" local shop time. */
export interface OpeningWindow {
  open: string;
  close: string;
}

/** Opening windows per weekday; an empty array means closed all day. */
export type WeeklyHours = Record<Weekday, OpeningWindow[]>;

/**
 * Single-row table of shop facts the owner edits from /admin/settings.
 * Every surface that shows contact details or hours reads from here.
 */
export interface ShopSettings {
  shop_name: string;
  short_name: string;
  tagline: string;
  /** Optional quality statement shown on the About page. */
  quality_policy: string;
  owner_name: string;
  founded_year: number;
  /** E.164, e.g. +919820261344. Also the WhatsApp number. */
  phone_mobile: string;
  phone_landline: string | null;
  email: string | null;
  address_street: string;
  address_locality: string;
  address_region: string;
  postal_code: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  service_area: string;
  /** IANA zone the opening hours are expressed in, e.g. Asia/Kolkata. */
  time_zone: string;
  brand_partners: string[];
  instagram_url: string | null;
  facebook_url: string | null;
  weekly_hours: WeeklyHours;
  /** Owner's kill switch for the public AI assistant (migration 0008). */
  assistant_enabled: boolean;
  updated_at: ISODateString;
}

export type ShopSettingsInput = Omit<ShopSettings, "updated_at">;
