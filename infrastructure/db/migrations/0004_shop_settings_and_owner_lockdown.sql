-- ============================================================================
-- InfoTech-Next — Migration 0004: shop settings + owner-only data access
-- ============================================================================
-- Target: Supabase Postgres 15+
-- Run in: Supabase SQL Editor (paste the whole file, click Run). Idempotent.
--
-- Part 1 — shop_settings (+ similar_products function for recommendations)
--   Shop facts (phone, address, hours, brands…) move out of source code into
--   a single-row table the owner edits from /admin/settings. The public site,
--   JSON-LD, and the AI agent's system prompt all read from here.
--   The INSERT below seeds today's values; after that the admin UI owns them.
--
-- Part 2 — owner lockdown
--   0001 granted `for all to authenticated using (true)` on every table and
--   on the storage buckets. With public sign-up enabled, ANY visitor could
--   register and then read/write all data with the public anon key.
--   The app never relies on those policies (all data access is server-side
--   with the service-role key, after an owner-allowlist check), so they are
--   dropped here. Anonymous read policies for public content are unchanged.
--
--   ALSO DO (dashboard, not SQL): Authentication → Sign In / Providers →
--   turn OFF "Allow new users to sign up".
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Part 1: shop_settings
-- ----------------------------------------------------------------------------

create table if not exists shop_settings (
  id                text primary key default 'default' check (id = 'default'),
  shop_name         text not null,
  short_name        text not null,
  tagline           text not null default '',
  quality_policy    text not null default '',
  owner_name        text not null,
  founded_year      int  not null check (founded_year between 1900 and 2100),
  phone_mobile      text not null,             -- E.164, also used for WhatsApp
  phone_landline    text,
  email             text,
  address_street    text not null,
  address_locality  text not null,
  address_region    text not null,
  postal_code       text not null,
  country           text not null default 'IN',
  latitude          double precision,
  longitude         double precision,
  service_area      text not null default '',
  time_zone         text not null default 'Asia/Kolkata',
  brand_partners    text[] not null default '{}',
  instagram_url     text,
  facebook_url      text,
  -- { "mon": [{"open":"10:00","close":"13:00"}], "tue": [...], ... }
  weekly_hours      jsonb not null default '{}'::jsonb,
  updated_at        timestamptz not null default now()
);

drop trigger if exists trg_shop_settings_updated_at on shop_settings;
create trigger trg_shop_settings_updated_at
  before update on shop_settings
  for each row execute function tg_set_updated_at();

insert into shop_settings (
  id, shop_name, short_name, tagline, quality_policy, owner_name, founded_year,
  phone_mobile, phone_landline, email,
  address_street, address_locality, address_region, postal_code, country,
  latitude, longitude, service_area, brand_partners, weekly_hours
) values (
  'default',
  'Infotech Systems and Solutions',
  'Infotech Systems',
  'The Computer Shop',
  'We shall deliver defect-free products, services and solutions to meet the requirements of our external customers — the first time, every time.',
  'Rahul Dixit',
  2010,
  '+919820261344',
  '0251-2801545',
  'rjdixit@yahoo.com',
  'Shop No. 1/A, Parshuram Bhuvan, Patkarwada, Bhagat Singh Road, Near Bank of India',
  'Dombivli East',
  'Maharashtra',
  '421201',
  'IN',
  19.2183,
  73.0864,
  'Dombivli',
  array['Dell','Acer','Asus','Intel','Lenovo','HP'],
  '{
    "mon": [{"open":"10:00","close":"13:00"}],
    "tue": [{"open":"10:00","close":"14:00"},{"open":"17:00","close":"21:00"}],
    "wed": [{"open":"10:00","close":"14:00"},{"open":"17:00","close":"21:00"}],
    "thu": [{"open":"10:00","close":"14:00"},{"open":"17:00","close":"21:00"}],
    "fri": [{"open":"10:00","close":"14:00"},{"open":"17:00","close":"21:00"}],
    "sat": [{"open":"10:00","close":"14:00"},{"open":"17:00","close":"21:00"}],
    "sun": [{"open":"10:00","close":"14:00"},{"open":"17:00","close":"21:00"}]
  }'::jsonb
)
on conflict (id) do nothing;

alter table shop_settings enable row level security;

drop policy if exists "anon read shop settings" on shop_settings;
create policy "anon read shop settings"
  on shop_settings for select to anon
  using (true);

-- ----------------------------------------------------------------------------
-- Part 1b: similar_products — "you might also like" from stored embeddings
-- ----------------------------------------------------------------------------
-- Uses the product's own embedding (no extra embedding API call per page view).

create or replace function similar_products(p_id uuid, match_count int default 4)
returns table (id uuid, similarity float)
language sql
stable
as $$
  select p.id, (1 - (p.embedding <=> src.embedding))::float as similarity
  from products p
  cross join (select embedding from products where id = p_id) src
  where p.id <> p_id
    and p.is_active = true
    and p.embedding is not null
    and src.embedding is not null
  order by p.embedding <=> src.embedding
  limit match_count;
$$;

grant execute on function similar_products(uuid, int) to service_role;

-- ----------------------------------------------------------------------------
-- Part 2: remove blanket authenticated access
-- ----------------------------------------------------------------------------

do $$
declare
  t text;
  tables text[] := array[
    'categories','products','product_images','conversations','leads',
    'tickets','knowledge_docs','knowledge_chunks','reviews','repair_gallery'
  ];
begin
  foreach t in array tables loop
    execute format('drop policy if exists "authenticated full access %1$s" on %1$I;', t);
  end loop;
end $$;

-- The faqs table was created outside the numbered migrations; drop any
-- blanket authenticated policy on it too, whatever it was named.
do $$
declare
  p record;
begin
  if to_regclass('public.faqs') is not null then
    execute 'alter table faqs enable row level security';
    for p in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = 'faqs'
        and 'authenticated' = any(roles)
    loop
      execute format('drop policy if exists %I on faqs;', p.policyname);
    end loop;
  end if;
end $$;

drop policy if exists "Authenticated manage product-images" on storage.objects;
drop policy if exists "Authenticated manage repair-gallery" on storage.objects;

-- ============================================================================
-- Sanity checks (optional):
--   select shop_name, phone_mobile from shop_settings;          -- 1 row
--   select tablename, policyname, roles from pg_policies
--     where schemaname = 'public' and 'authenticated' = any(roles);  -- 0 rows
-- ============================================================================
