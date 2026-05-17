# Database Migrations

Physical schema for the InfoTech-Next project. Companion to `docs/03-design/data-model.md` (logical model).

## How to run

### Option A — Supabase Dashboard (simplest, first-time setup)

1. Create a new Supabase project (region: **ap-south-1 / Mumbai**)
2. Go to **Database → Extensions** and enable: `vector`, `uuid-ossp`, `pg_trgm`
3. Go to **SQL Editor → New Query**
4. Paste the contents of `0001_initial_schema.sql`
5. Click **Run**
6. Verify with the sanity checks at the bottom of the migration file

### Option B — Supabase CLI (preferred for repeatable setups)

```bash
# One-time setup
npm install -g supabase
supabase login
supabase link --project-ref <your-project-ref>

# Apply migrations
supabase db push
```

### Option C — psql (self-hosted Postgres)

```bash
psql "$DATABASE_URL" -f 0001_initial_schema.sql
```

## Migration file naming convention

`NNNN_<short_description>.sql` where NNNN is a zero-padded sequence number.
Migrations are forward-only and idempotent where reasonable.
Never edit a migration once it has been applied to a deployed environment — write a new one instead.

## Post-migration checklist

After `0001_initial_schema.sql` runs successfully:

- [ ] `select count(*) from categories;` returns **16**
- [ ] `select extname from pg_extension where extname in ('vector','uuid-ossp','pg_trgm');` returns **3 rows**
- [ ] `select indexname from pg_indexes where tablename='products';` shows the HNSW index `idx_products_embedding`
- [ ] Both storage buckets `product-images` and `repair-gallery` exist (visible in Supabase Dashboard → Storage)
- [ ] RLS is enabled on all 10 application tables (rowsecurity = true)

## Rollback

For local/dev, drop the schema:

```sql
-- DESTRUCTIVE — never run in production
drop schema public cascade;
create schema public;
```

For production: write a new migration that explicitly drops/alters what's needed.
