-- ============================================================================
-- InfoTech-Next — Migration 0003: add content_hash to knowledge_docs
-- ============================================================================
-- Target: Supabase Postgres 15+
-- Run in: Supabase SQL Editor (or via the migrations workflow)
--
-- Purpose:
--   Add a SHA-256 content hash column to knowledge_docs so the ingestion
--   script (INF-069) can skip re-embedding documents whose body content
--   has not changed since the last run.
--
-- Why a hash, not a timestamp:
--   File-modification timestamps are unreliable across operating systems
--   and CI environments (touching a file changes mtime without changing
--   content). A SHA-256 of the body text is deterministic and content-true:
--   identical body produces identical hash regardless of when or how the
--   file was last touched.
--
-- Why hex string, not bytea:
--   SHA-256 always produces exactly 64 hex characters when stringified.
--   Storing as text keeps debugging trivial (you can SELECT it and read it)
--   and round-trips cleanly through any client. The few bytes saved by
--   using bytea aren't worth losing readability.
--
-- Why nullable:
--   Existing rows (currently 0, but in general) won't have a hash on first
--   apply. The script treats NULL as "hash mismatch" and re-embeds, which
--   is the safe default behaviour. Once a doc has been re-ingested by the
--   new script, the column is populated for future skip-checks.
--
-- Idempotency:
--   Uses IF NOT EXISTS so re-running this migration is a no-op.
-- ============================================================================

alter table knowledge_docs
  add column if not exists content_hash text;

-- Optional brief index to support lookups by hash. We don't currently look
-- up by hash directly (the script looks up by source_path then compares
-- hashes in application code), but adding a btree index is cheap and
-- future-proofs us if we ever want to deduplicate identical content across
-- different source paths.
create index if not exists idx_knowledge_docs_content_hash
  on knowledge_docs (content_hash);

-- ============================================================================
-- Sanity check (run manually after migration):
--
--   select column_name, data_type, is_nullable
--   from information_schema.columns
--   where table_name = 'knowledge_docs'
--     and column_name = 'content_hash';
--   -- Expect: content_hash | text | YES
--
--   select indexname from pg_indexes
--   where tablename = 'knowledge_docs'
--     and indexname = 'idx_knowledge_docs_content_hash';
--   -- Expect: one row
-- ============================================================================
-- END OF MIGRATION 0003
-- ============================================================================