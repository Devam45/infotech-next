-- ============================================================================
-- 0010 — Server warnings and errors kept for 30 days (audit, 2026-10-29)
--   The hosting plan's logs last about an hour, so problems (AI model
--   failovers, failed pages) were invisible by the next morning. The live
--   site now records each warning and error here; admin Insights shows them
--   grouped. Rows hold a developer message and a scrubbed detail only:
--   never customer messages, names or contact details.
--   Access: service role only (RLS on, no policies), like 0005/0006/0007.
--   Requires pg_cron (enabled by 0007).
-- ============================================================================

create table if not exists app_errors (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  level       text not null check (level in ('warn', 'error')),
  message     text not null check (char_length(message) <= 200),
  detail      text check (char_length(detail) <= 400),
  release     text
);

create index if not exists idx_app_errors_created on app_errors (created_at desc);

alter table app_errors enable row level security;
revoke all on app_errors from public, anon, authenticated;
grant select, insert, delete on app_errors to service_role;

-- Keep 30 days. Runs daily at 03:20 IST (21:50 UTC), after the retention job.
select cron.schedule(
  'infotech-app-errors-retention',
  '50 21 * * *',
  $cron$delete from public.app_errors where created_at < now() - interval '30 days'$cron$
);

-- Verify:
--   select count(*) from app_errors;                                -- 0 (or a few)
--   select jobname, schedule from cron.job where jobname like 'infotech-%';
--                                                                    -- includes infotech-app-errors-retention
