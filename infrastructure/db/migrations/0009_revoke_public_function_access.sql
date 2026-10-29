-- ============================================================================
-- 0009 — Least privilege for the app's database functions (security review)
--   Postgres lets PUBLIC execute every new function, and 0002 also granted
--   append_conversation_messages to `authenticated`. Row-level security
--   blocks these calls today (verified 2026-10-28 with the anon key), but
--   the app only ever calls them server-side with the service-role key, so
--   the public key has no reason to reach them at all.
--   Same pattern as 0005/0006/0007, which already revoke their functions.
-- ============================================================================

revoke execute on function append_conversation_messages(uuid, jsonb)
  from public, anon, authenticated;
revoke execute on function search_knowledge(vector, float, int, lang_code, text)
  from public, anon, authenticated;
revoke execute on function search_products(vector, float, int, text, text, int, int, boolean)
  from public, anon, authenticated;
revoke execute on function similar_products(uuid, int)
  from public, anon, authenticated;

grant execute on function append_conversation_messages(uuid, jsonb) to service_role;
grant execute on function search_knowledge(vector, float, int, lang_code, text) to service_role;
grant execute on function search_products(vector, float, int, text, text, int, int, boolean) to service_role;
grant execute on function similar_products(uuid, int) to service_role;

-- Verify (expect four rows, every one `false`):
--   select p.proname, has_function_privilege('anon', p.oid, 'execute') as anon_can_run
--   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--   where n.nspname = 'public'
--     and p.proname in ('append_conversation_messages', 'search_knowledge',
--                       'search_products', 'similar_products');
