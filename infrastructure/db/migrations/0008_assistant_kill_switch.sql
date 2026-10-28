-- ============================================================================
-- 0008 — AI assistant kill switch (WS5)
--   The owner can pause the public AI assistant from /admin/settings. While
--   paused, /api/chat makes no model calls and replies with the "please
--   WhatsApp us" message. Defaults to on; the app also treats a missing
--   column as on, so code and migration can be deployed in either order.
-- ============================================================================

alter table shop_settings
  add column if not exists assistant_enabled boolean not null default true;

-- Verify:
--   select assistant_enabled from shop_settings;   -- 1 row, true
