-- ============================================================================
-- 0012 — Devices that ring when a customer leaves a request (2026-12-31)
--   One row per phone or computer on which the owner turned alerts on. The
--   address belongs to the browser's push service (Google, Apple, Mozilla,
--   Microsoft). A push carries no customer data; the device asks the site for
--   it with the owner's sign-in. Dead addresses are removed when they fail.
--   Access: service role only (RLS on, no policies), like 0010.
-- ============================================================================

create table if not exists push_devices (
  address     text primary key check (char_length(address) <= 1000),
  created_at  timestamptz not null default now()
);

alter table push_devices enable row level security;
revoke all on push_devices from public, anon, authenticated;
grant select, insert, update, delete on push_devices to service_role;

-- Verify:
--   select count(*) from push_devices;                                    -- 0
--   select rowsecurity from pg_tables where tablename = 'push_devices';   -- true
