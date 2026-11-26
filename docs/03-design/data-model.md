# Data Model — InfoTech-Next

> **Version:** 1.0
> Logical data model. The physical SQL migration is in `infrastructure/db/migrations/`.

---

## 1. Entity Catalog

| Entity            | Purpose                          | Owner Edits?   | Customer Reads?    |
| ----------------- | -------------------------------- | -------------- | ------------------ |
| Category          | Product categorization           | Yes            | Yes                |
| Product           | Items for sale                   | Yes            | Yes (active only)  |
| ProductImage      | Photos linked to products        | Yes            | Yes                |
| Conversation      | Chatbot session record           | No (auto)      | Indirect           |
| Lead              | Buying intent captured           | Read/update    | No                 |
| Ticket            | Repair/install request           | Read/update    | No                 |
| KnowledgeDoc      | RAG source document              | Yes            | Indirect (via bot) |
| KnowledgeChunk    | Chunked, embedded slice of a doc | Auto from doc  | Indirect           |
| Review            | Customer testimonial             | Yes (moderate) | Yes (approved)     |
| RepairGalleryItem | Before/after repair photos       | Yes            | Yes (published)    |
| User              | Owner login                      | Self           | No                 |

---

## 2. Conceptual Relationships

```
Category 1──N Product N──N (via ProductImage) Image
                  │
                  └──N Lead (suggested_product_id, nullable)

Conversation 1──N Lead
Conversation 1──N Ticket

KnowledgeDoc 1──N KnowledgeChunk

User (owner) ── manages ── everything
```

---

## 3. Entity Definitions

### 3.1 Category

- `id` (UUID, PK)
- `name` (string, unique)
- `slug` (string, unique, URL-safe)
- `icon` (string, optional — icon name/path)
- `sort_order` (int)
- `created_at` (timestamp)

**Seed data:** Laptops, Desktops & PCs, Printers, CCTV Systems, Cameras, NVR/DVR, Keyboards, Mice, Speakers, Headphones, Cables, RAM, Storage, Graphics Cards, Networking, Other Accessories.

### 3.2 Product

- `id` (UUID, PK)
- `name` (string)
- `category_id` (FK → Category)
- `brand` (string, required)
- `model` (string, optional)
- `specs` (JSON — flexible key-value, varies per category)
- `description` (text)
- `price_min` (int, INR)
- `price_max` (int, INR)
- `quantity` (int, ≥ 0)
- `condition` (enum: new | refurbished | used)
- `is_featured` (bool — homepage prominence)
- `is_active` (bool — soft delete)
- `embedding` (vector, dim = provider-specific)
- `embedding_text` (text — what was embedded; useful for debugging)
- `created_at`, `updated_at` (timestamp)

**Indexes:**

- B-tree on `category_id`
- B-tree on `brand`
- Partial index on `is_active = true`
- HNSW on `embedding` (cosine ops)

### 3.3 ProductImage

- `id`, `product_id` (FK), `storage_path` (string), `alt_text` (string), `is_primary` (bool), `sort_order` (int), `created_at`

**Constraint:** unique partial index on `(product_id) WHERE is_primary = true` → only one primary image per product.

### 3.4 Conversation

- `id` (UUID, PK)
- `session_id` (string — client-generated, in sessionStorage: one per browser tab, new after 30 idle minutes)
- `messages` (JSON array — full chat history)
- `language` (enum: en | hi | mr)
- `detected_intent` (enum: buy | repair | cctv_install | general_info | unknown)
- `message_count` (int)
- `customer_name`, `customer_phone` (string, nullable — filled when collected)
- `created_at`, `updated_at`

### 3.5 Lead

- `id`, `conversation_id` (FK, nullable)
- `customer_name`, `phone` (string, required)
- `intent` (string — short summary)
- `requirements` (JSON: { purpose, budget_min, budget_max, brand_preference, ... })
- `suggested_product_id` (FK Product, nullable)
- `notes` (text)
- `status` (enum: new | contacted | converted | lost)
- `owner_notes` (text — private)
- `created_at`, `updated_at`

### 3.6 Ticket

- `id`, `conversation_id` (FK, nullable)
- `customer_name`, `phone`
- `device_type` (enum: laptop | desktop | printer | cctv)
- `brand_model` (string, optional)
- `problem_description` (text, required)
- `urgency` (enum: low | medium | high)
- `estimated_price_min`, `estimated_price_max` (int, optional)
- `preferred_time` (string)
- `is_installation` (bool — distinguishes CCTV install from repair)
- `status` (enum: new | in_progress | awaiting_customer | resolved | closed)
- `owner_notes` (text)
- `created_at`, `updated_at`

### 3.7 KnowledgeDoc

- `id`, `title`, `category` (string: policy | buying_guide | specs_explainer | repair_diagnosis | cctv_guide)
- `language` (enum)
- `source_path` (string — original markdown file path)
- `created_at`, `updated_at`

### 3.8 KnowledgeChunk

- `id`, `doc_id` (FK), `chunk_index` (int)
- `content` (text — the chunk's text)
- `embedding` (vector)
- `token_count` (int)
- `created_at`

**Index:** HNSW on `embedding`.

### 3.9 Review

- `id`, `customer_name`, `rating` (int 1-5), `comment` (text)
- `is_approved` (bool, default false)
- `is_featured` (bool, default false)
- `created_at`

### 3.10 RepairGalleryItem

- `id`, `title`, `description`
- `device_type` (enum)
- `before_image_path`, `after_image_path` (string)
- `is_published` (bool, default false)
- `sort_order` (int)
- `created_at`

### 3.11 User

Managed by the auth provider's user table. Application has a single role (`owner`) for v1 — multi-role is v2+.

---

## 4. Data Quality Constraints

- Phone numbers: stored E.164 (`+91XXXXXXXXXX`). Validation in application layer; DB stores as text.
- All currency: INTEGER rupees. No paise, no floats.
- All timestamps: `timestamptz` (UTC); display layer converts to IST.
- All free-text inputs: trimmed of leading/trailing whitespace before insert.
- Soft delete via `is_active` for Products; hard delete only by owner.
- Conversations are append-only (messages JSONB grows); no deletes.

---

## 5. Index Strategy

| Table            | Index                                            | Purpose             |
| ---------------- | ------------------------------------------------ | ------------------- |
| products         | `(category_id)`                                  | Filter by category  |
| products         | `(brand)`                                        | Filter by brand     |
| products         | `is_active` partial                              | Public listing perf |
| products         | `is_featured` partial                            | Homepage perf       |
| products         | HNSW on `embedding`                              | Vector search       |
| product_images   | `(product_id)`                                   | Join in listings    |
| conversations    | `(session_id)`                                   | Resume sessions     |
| conversations    | `(created_at DESC)`                              | Recency queries     |
| leads            | `(status)`                                       | Inbox filtering     |
| leads            | `(created_at DESC)`                              | Inbox ordering      |
| tickets          | `(status)`, `(device_type)`, `(created_at DESC)` | Inbox               |
| knowledge_chunks | `(doc_id)`, HNSW on `embedding`                  | RAG retrieval       |
| reviews          | `is_approved` partial                            | Public reviews      |
| repair_gallery   | `is_published` partial                           | Public gallery      |

---

## 6. Row Level Security Strategy

| Table            | Public SELECT    | Public INSERT/UPDATE/DELETE | Owner (authenticated) |
| ---------------- | ---------------- | --------------------------- | --------------------- |
| products         | active = true    | None                        | All                   |
| categories       | All              | None                        | All                   |
| product_images   | All              | None                        | All                   |
| conversations    | None             | None (via API service-role) | All                   |
| leads            | None             | None (via API service-role) | All                   |
| tickets          | None             | None (via API service-role) | All                   |
| knowledge_docs   | None             | None                        | All                   |
| knowledge_chunks | None             | None                        | All                   |
| reviews          | approved = true  | None                        | All                   |
| repair_gallery   | published = true | None                        | All                   |

Public inserts (leads, tickets, conversations) happen server-side using the service role key — RLS doesn't block them but the API enforces validation.

---

## 7. Embedding Strategy

- **Dimension:** matches the configured embedding provider. For default Gemini text-embedding-004, dim = 768.
- **What gets embedded for products:** `name + brand + model + category_name + description + specs_as_string + condition`. The resulting text is stored in `embedding_text` for transparency.
- **What gets embedded for knowledge:** each chunk's content directly.
- **Re-embedding triggers:** when name, brand, model, description, or specs change.

**Provider migration concern:** if the embedding provider changes (e.g., Gemini 768 → OpenAI 1536), the column type must change and all embeddings must be regenerated. This is documented in ADR-005.

---

## 8. Naming Conventions

- Tables: `snake_case`, plural (`products`, `knowledge_chunks`)
- Columns: `snake_case` (`created_at`, `is_active`)
- Primary key: always `id` (UUID v4)
- Foreign keys: `<referenced_table_singular>_id` (`category_id`)
- Boolean columns: `is_*` or `has_*` prefix
- Timestamps: `*_at` suffix
- Enums: `snake_case` Postgres types

---

## 9. Future Schema Considerations (not v1)

| Concern                       | When | Plan                                                       |
| ----------------------------- | ---- | ---------------------------------------------------------- |
| Multi-tenant (multiple shops) | v3+  | Add `shop_id` to most tables, RLS per shop                 |
| Order/Quote tracking          | v2   | New `quotes` table; remains separate from leads            |
| Customer accounts             | v2   | New `customers` table; link to leads/tickets retroactively |
| Audit log                     | v1.5 | Event-sourced log table for compliance                     |
| Marathi content               | v1.5 | Already enum-supported; add docs in `mr`                   |
| Inventory adjustments / log   | v2   | `inventory_movements` table                                |
| Search analytics              | v2   | `search_queries` table for query log                       |
