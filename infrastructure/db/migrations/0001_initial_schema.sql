-- ============================================================================
-- InfoTech-Next — Initial Schema Migration (domain-aligned)
-- ============================================================================
-- Target: Supabase Postgres 15+ with pgvector extension
-- Region recommendation: ap-south-1 (Mumbai)
-- Run in: Supabase SQL Editor (or via Supabase CLI: supabase db push)
--
-- This migration is IDEMPOTENT where possible (uses IF NOT EXISTS, etc.)
-- but is intended to run once on a fresh database.
--
-- Companion docs:
--   - docs/03-design/data-model.md  (logical model rationale)
--   - docs/04-adr/ADR-004-supabase-data-platform.md
--   - docs/04-adr/ADR-005-embedding-strategy.md  (why 768 dimensions)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. EXTENSIONS
-- ----------------------------------------------------------------------------

create extension if not exists "uuid-ossp";   -- for uuid_generate_v4()
create extension if not exists vector;        -- for pgvector
create extension if not exists pg_trgm;       -- for trigram-based fuzzy text search

-- ----------------------------------------------------------------------------
-- 2. ENUMS
-- ----------------------------------------------------------------------------
-- Centralized type definitions. Adding a new value requires:
--   ALTER TYPE <name> ADD VALUE 'new_value';
-- Note: enum values cannot be removed without recreating the type.

do $$ begin
  create type product_condition as enum ('new', 'refurbished');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lead_status as enum ('new', 'contacted', 'qualified', 'lost', 'won');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ticket_status as enum (
    'new', 'in_progress', 'completed', 'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type ticket_urgency as enum ('low', 'medium', 'high');
exception when duplicate_object then null; end $$;

do $$ begin
  create type device_type as enum ('laptop', 'desktop', 'printer', 'cctv');
exception when duplicate_object then null; end $$;

do $$ begin
  create type intent_type as enum (
    'buy', 'repair', 'cctv_install', 'general_info', 'unknown'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type lang_code as enum ('en', 'hi', 'mr');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 3. SHARED HELPER: auto-update updated_at timestamps
-- ----------------------------------------------------------------------------

create or replace function tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. TABLE: categories
-- ----------------------------------------------------------------------------
-- Product categories — locked seed list per requirements.

create table if not exists categories (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null unique,
  slug        text not null unique,
  icon        text,                          -- lucide icon name or path
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists idx_categories_sort
  on categories (sort_order, name)
  where is_active = true;

-- Seed categories. ON CONFLICT keeps this idempotent.
insert into categories (name, slug, sort_order) values
  ('Laptops',              'laptops',          1),
  ('Desktops & PCs',       'desktops',         2),
  ('Printers',             'printers',         3),
  ('CCTV Systems',         'cctv',             4),
  ('Cameras',              'cameras',          5),
  ('NVR / DVR',            'nvr-dvr',          6),
  ('Keyboards',            'keyboards',        7),
  ('Mice',                 'mice',             8),
  ('Speakers',             'speakers',         9),
  ('Headphones',           'headphones',       10),
  ('Cables',               'cables',           11),
  ('RAM',                  'ram',              12),
  ('Storage (HDD/SSD)',    'storage',          13),
  ('Graphics Cards',       'graphics-cards',   14),
  ('Networking',           'networking',       15),
  ('Other Accessories',    'accessories',      99)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 5. TABLE: products
-- ----------------------------------------------------------------------------
-- The catalog. Embedding column dimension = 768 to match Gemini text-embedding-004.
-- If switching embedding provider, see ADR-005 for migration playbook.

create table if not exists products (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,
  category_id     uuid references categories(id) on delete restrict,
  brand           text,                                -- nullable to match domain (Product.brand: string | null)
  model           text,
  specs           jsonb not null default '{}'::jsonb,  -- flexible per category
  description     text,

  -- Price range — never store exact price for public exposure (ADR-007)
  price_min       int check (price_min is null or price_min >= 0),
  price_max       int check (price_max is null or price_max >= 0),
  check (price_min is null or price_max is null or price_min <= price_max),

  quantity        int not null default 0 check (quantity >= 0),
  condition       product_condition not null default 'new',
  is_featured     boolean not null default false,
  is_active       boolean not null default true,       -- soft delete

  -- Vector search fields (Gemini text-embedding-004 = 768 dimensions)
  embedding       vector(768),
  embedding_text  text,        -- the text that was embedded; for debugging

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists idx_products_category    on products (category_id);
create index if not exists idx_products_brand_lower on products (lower(brand));
create index if not exists idx_products_active      on products (is_active) where is_active = true;
create index if not exists idx_products_featured    on products (is_featured) where is_featured = true;
create index if not exists idx_products_name_trgm   on products using gin (name gin_trgm_ops);

-- HNSW index for fast approximate nearest neighbour vector search
-- (cosine distance is the operator class for similarity-as-1-minus-distance semantics)
create index if not exists idx_products_embedding
  on products using hnsw (embedding vector_cosine_ops);

drop trigger if exists trg_products_updated_at on products;
create trigger trg_products_updated_at
  before update on products
  for each row execute function tg_set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. TABLE: product_images
-- ----------------------------------------------------------------------------
-- Path-based images. Actual files live in Supabase Storage bucket 'product-images'.

create table if not exists product_images (
  id            uuid primary key default uuid_generate_v4(),
  product_id    uuid not null references products(id) on delete cascade,
  storage_path  text not null,                  -- path in Supabase Storage
  alt_text      text,
  is_primary    boolean not null default false,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists idx_product_images_product on product_images (product_id);

-- Enforce at most one primary image per product
create unique index if not exists idx_product_images_one_primary
  on product_images (product_id) where is_primary = true;

-- ----------------------------------------------------------------------------
-- 7. TABLE: conversations
-- ----------------------------------------------------------------------------
-- Chatbot session log. session_id is client-generated, persisted in localStorage.
-- messages JSONB grows as the conversation progresses (append-only by convention).

create table if not exists conversations (
  id                uuid primary key default uuid_generate_v4(),
  session_id        text not null,
  messages          jsonb not null default '[]'::jsonb,
  language          lang_code default 'en',
  detected_intent   intent_type default 'unknown',
  message_count     int not null default 0,
  customer_name     text,
  customer_phone    text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists idx_conversations_session  on conversations (session_id);
create index if not exists idx_conversations_created  on conversations (created_at desc);
create index if not exists idx_conversations_intent   on conversations (detected_intent);

drop trigger if exists trg_conversations_updated_at on conversations;
create trigger trg_conversations_updated_at
  before update on conversations
  for each row execute function tg_set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. TABLE: leads
-- ----------------------------------------------------------------------------
-- Buying-intent capture. One conversation can produce multiple leads
-- (rare but allowed), or none.

create table if not exists leads (
  id                    uuid primary key default uuid_generate_v4(),
  conversation_id       uuid references conversations(id) on delete set null,
  customer_name         text not null,
  customer_phone        text not null,
  intent                text,                              -- 'gaming laptop', etc.
  requirements          jsonb not null default '{}'::jsonb,
  suggested_product_id  uuid references products(id) on delete set null,
  notes                 text,
  status                lead_status not null default 'new',
  owner_notes           text,                              -- private to owner
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists idx_leads_status        on leads (status);
create index if not exists idx_leads_created       on leads (created_at desc);
create index if not exists idx_leads_conversation  on leads (conversation_id);

drop trigger if exists trg_leads_updated_at on leads;
create trigger trg_leads_updated_at
  before update on leads
  for each row execute function tg_set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. TABLE: tickets
-- ----------------------------------------------------------------------------
-- Repair or CCTV-installation request. device_type enum is strict per scope:
-- laptop, desktop, printer, cctv only. is_installation distinguishes
-- installs from repairs.

create table if not exists tickets (
  id                     uuid primary key default uuid_generate_v4(),
  conversation_id        uuid references conversations(id) on delete set null,
  customer_name          text not null,
  customer_phone         text not null,
  device_type            device_type not null,
  brand_model            text,
  problem_description    text not null check (length(problem_description) >= 1),
  urgency                ticket_urgency not null default 'medium',
  estimated_price_min    int,
  estimated_price_max    int,
  preferred_time         text,
  is_installation        boolean not null default false,
  status                 ticket_status not null default 'new',
  owner_notes            text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index if not exists idx_tickets_status   on tickets (status);
create index if not exists idx_tickets_device   on tickets (device_type);
create index if not exists idx_tickets_created  on tickets (created_at desc);
create index if not exists idx_tickets_urgency  on tickets (urgency) where urgency = 'high';

drop trigger if exists trg_tickets_updated_at on tickets;
create trigger trg_tickets_updated_at
  before update on tickets
  for each row execute function tg_set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. TABLE: knowledge_docs + knowledge_chunks
-- ----------------------------------------------------------------------------
-- knowledge_docs is the source document (one markdown file = one doc).
-- knowledge_chunks holds the chunked, embedded slices used for retrieval.

create table if not exists knowledge_docs (
  id           uuid primary key default uuid_generate_v4(),
  title        text not null,
  category     text not null,                       -- policy, buying_guide, etc.
  language     lang_code not null default 'en',
  source_path  text unique,                         -- relative path of source md
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_knowledge_docs_category on knowledge_docs (category);
create index if not exists idx_knowledge_docs_language on knowledge_docs (language);

drop trigger if exists trg_knowledge_docs_updated_at on knowledge_docs;
create trigger trg_knowledge_docs_updated_at
  before update on knowledge_docs
  for each row execute function tg_set_updated_at();

create table if not exists knowledge_chunks (
  id           uuid primary key default uuid_generate_v4(),
  doc_id       uuid not null references knowledge_docs(id) on delete cascade,
  chunk_index  int not null,
  content      text not null,
  embedding    vector(768),
  token_count  int,
  created_at   timestamptz not null default now(),
  unique (doc_id, chunk_index)
);

create index if not exists idx_knowledge_chunks_doc  on knowledge_chunks (doc_id);
create index if not exists idx_knowledge_chunks_embedding
  on knowledge_chunks using hnsw (embedding vector_cosine_ops);

-- ----------------------------------------------------------------------------
-- 11. TABLE: reviews
-- ----------------------------------------------------------------------------
-- Customer testimonials. Moderated by owner; only is_approved=true is public.

create table if not exists reviews (
  id             uuid primary key default uuid_generate_v4(),
  customer_name  text not null,
  rating         int not null check (rating between 1 and 5),
  comment        text not null,
  is_approved    boolean not null default false,
  is_featured    boolean not null default false,
  created_at     timestamptz not null default now()
);

create index if not exists idx_reviews_approved on reviews (is_approved) where is_approved = true;
create index if not exists idx_reviews_featured on reviews (is_featured) where is_featured = true;

-- ----------------------------------------------------------------------------
-- 12. TABLE: repair_gallery
-- ----------------------------------------------------------------------------
-- Before/after photos of completed repairs. Trust amplification feature.

create table if not exists repair_gallery (
  id                  uuid primary key default uuid_generate_v4(),
  title               text not null,
  description         text,
  device_type         device_type,
  before_image_path   text not null,
  after_image_path    text not null,
  is_published        boolean not null default false,
  sort_order          int not null default 0,
  created_at          timestamptz not null default now()
);

create index if not exists idx_repair_gallery_published
  on repair_gallery (is_published, sort_order) where is_published = true;

-- ============================================================================
-- 13. RPC FUNCTIONS — semantic search
-- ============================================================================
-- These are the only entry points used by the application layer for vector
-- search. Keeping the SQL behind RPCs lets us evolve the algorithm without
-- changing application code.

create or replace function search_products(
  query_embedding         vector(768),
  match_threshold         float    default 0.5,
  match_count             int      default 5,
  filter_category_slug    text     default null,
  filter_brand            text     default null,
  filter_min_price        int      default null,
  filter_max_price        int      default null,
  filter_in_stock_only    boolean  default true
)
returns table (
  id              uuid,
  name            text,
  brand           text,
  model           text,
  category_name   text,
  category_slug   text,
  specs           jsonb,
  description     text,
  price_min       int,
  price_max       int,
  quantity        int,
  condition       product_condition,
  similarity      float
)
language plpgsql
stable
as $$
begin
  return query
  select
    p.id, p.name, p.brand, p.model,
    c.name as category_name,
    c.slug as category_slug,
    p.specs, p.description,
    p.price_min, p.price_max, p.quantity, p.condition,
    (1 - (p.embedding <=> query_embedding))::float as similarity
  from products p
  join categories c on c.id = p.category_id
  where
    p.is_active = true
    and p.embedding is not null
    and (1 - (p.embedding <=> query_embedding)) > match_threshold
    and (filter_category_slug is null or c.slug = filter_category_slug)
    and (filter_brand is null or lower(p.brand) = lower(filter_brand))
    and (filter_min_price is null or p.price_max is null or p.price_max >= filter_min_price)
    and (filter_max_price is null or p.price_min is null or p.price_min <= filter_max_price)
    and (filter_in_stock_only = false or p.quantity > 0)
  order by p.embedding <=> query_embedding
  limit match_count;
end;
$$;

create or replace function search_knowledge(
  query_embedding   vector(768),
  match_threshold   float     default 0.5,
  match_count       int       default 5,
  filter_language   lang_code default 'en',
  filter_category   text      default null
)
returns table (
  chunk_id     uuid,
  doc_id       uuid,
  doc_title    text,
  doc_category text,
  content      text,
  similarity   float
)
language plpgsql
stable
as $$
begin
  return query
  select
    kc.id as chunk_id,
    kc.doc_id,
    kd.title as doc_title,
    kd.category as doc_category,
    kc.content,
    (1 - (kc.embedding <=> query_embedding))::float as similarity
  from knowledge_chunks kc
  join knowledge_docs kd on kd.id = kc.doc_id
  where
    kc.embedding is not null
    and kd.language = filter_language
    and (1 - (kc.embedding <=> query_embedding)) > match_threshold
    and (filter_category is null or kd.category = filter_category)
  order by kc.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- ============================================================================
-- 14. ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- Strategy:
--   * Public reads (anon role): only what should be publicly visible.
--   * Public writes: none — all inserts to leads/tickets/conversations happen
--     server-side using the service_role key, which bypasses RLS entirely.
--   * Authenticated owner role: full access for managing the shop.

alter table categories         enable row level security;
alter table products           enable row level security;
alter table product_images     enable row level security;
alter table conversations      enable row level security;
alter table leads              enable row level security;
alter table tickets            enable row level security;
alter table knowledge_docs     enable row level security;
alter table knowledge_chunks   enable row level security;
alter table reviews            enable row level security;
alter table repair_gallery     enable row level security;

-- ---- Public SELECT policies (anon role) ----

drop policy if exists "anon read active categories" on categories;
create policy "anon read active categories"
  on categories for select to anon
  using (is_active = true);

drop policy if exists "anon read active products" on products;
create policy "anon read active products"
  on products for select to anon
  using (is_active = true);

drop policy if exists "anon read product images" on product_images;
create policy "anon read product images"
  on product_images for select to anon
  using (true);

drop policy if exists "anon read approved reviews" on reviews;
create policy "anon read approved reviews"
  on reviews for select to anon
  using (is_approved = true);

drop policy if exists "anon read published gallery" on repair_gallery;
create policy "anon read published gallery"
  on repair_gallery for select to anon
  using (is_published = true);

-- Note: conversations, leads, tickets, knowledge_* have NO anon SELECT.
-- API routes that need to write these use the service_role key.

-- ---- Authenticated (owner) full-access policies ----

do $$
declare
  t text;
  tables text[] := array[
    'categories','products','product_images','conversations','leads',
    'tickets','knowledge_docs','knowledge_chunks','reviews','repair_gallery'
  ];
begin
  foreach t in array tables loop
    execute format(
      'drop policy if exists "authenticated full access %1$s" on %1$I;', t
    );
    execute format(
      'create policy "authenticated full access %1$s" on %1$I '
      'for all to authenticated using (true) with check (true);', t
    );
  end loop;
end $$;

-- ============================================================================
-- 15. STORAGE BUCKETS
-- ============================================================================
-- Buckets must exist before product images can be uploaded.
-- Supabase Storage bucket creation can ALSO be done in the dashboard UI;
-- this is the SQL equivalent for reproducibility.

insert into storage.buckets (id, name, public)
  values ('product-images', 'product-images', true)
  on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
  values ('repair-gallery', 'repair-gallery', true)
  on conflict (id) do nothing;

-- Storage RLS: public read; authenticated upload/delete.
-- Supabase creates default policies; we override below.

drop policy if exists "Public read product-images" on storage.objects;
create policy "Public read product-images"
  on storage.objects for select to anon
  using (bucket_id = 'product-images');

drop policy if exists "Public read repair-gallery" on storage.objects;
create policy "Public read repair-gallery"
  on storage.objects for select to anon
  using (bucket_id = 'repair-gallery');

drop policy if exists "Authenticated manage product-images" on storage.objects;
create policy "Authenticated manage product-images"
  on storage.objects for all to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "Authenticated manage repair-gallery" on storage.objects;
create policy "Authenticated manage repair-gallery"
  on storage.objects for all to authenticated
  using (bucket_id = 'repair-gallery')
  with check (bucket_id = 'repair-gallery');

-- ============================================================================
-- 16. SCHEMA SANITY CHECKS (run after migration)
-- ============================================================================
-- These don't enforce anything; they're for the developer to verify.
--
--   select count(*) from categories;                       -- expect 16
--   select extname from pg_extension where extname='vector';  -- expect 1 row
--   select indexname from pg_indexes
--     where tablename='products' and indexname like '%embedding%';
--   select schemaname, tablename, rowsecurity from pg_tables
--     where schemaname='public' order by tablename;
--
-- ============================================================================
-- END OF MIGRATION 0001
-- ============================================================================