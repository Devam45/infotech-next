-- ============================================================================
-- Test for migration 0007 (retention + customer data requests).
-- Safe to run on any database, including production: everything happens
-- inside one transaction that is ROLLED BACK at the end — nothing is kept.
--
-- Run in: Supabase SQL Editor, after 0007. Expected result:
--   NOTICE  0007 data protection: all checks passed
-- Any failed check raises an error naming it (and still rolls back).
-- ============================================================================

begin;

do $$
declare
  old_ts   timestamptz := now() - interval '13 months';
  c_plain  uuid; c_won uuid; c_repair uuid; c_recent uuid; c_person uuid;
  l_new    uuid; l_won uuid; l_person uuid;
  t_cancel uuid; t_done uuid; t_person uuid;
  r        jsonb;
  exported jsonb;
begin
  -- ---------------------------------------------------------------- retention
  insert into conversations (session_id, updated_at, created_at)
    values ('test-0007-plain', old_ts, old_ts) returning id into c_plain;
  insert into conversations (session_id, updated_at, created_at)
    values ('test-0007-won', old_ts, old_ts) returning id into c_won;
  insert into conversations (session_id, updated_at, created_at)
    values ('test-0007-repair', old_ts, old_ts) returning id into c_repair;
  insert into conversations (session_id) values ('test-0007-recent') returning id into c_recent;

  insert into leads (conversation_id, customer_name, customer_phone, status, updated_at, created_at)
    values (null, 'Old Enquiry', '+919999900001', 'new', old_ts, old_ts) returning id into l_new;
  insert into leads (conversation_id, customer_name, customer_phone, status, updated_at, created_at)
    values (c_won, 'Old Buyer', '+919999900001', 'won', old_ts, old_ts) returning id into l_won;
  insert into tickets (customer_name, customer_phone, device_type, problem_description, status, updated_at, created_at)
    values ('Old Cancel', '+919999900001', 'laptop', 'test', 'cancelled', old_ts, old_ts) returning id into t_cancel;
  insert into tickets (conversation_id, customer_name, customer_phone, device_type, problem_description, status, updated_at, created_at)
    values (c_repair, 'Old Repair', '+919999900001', 'laptop', 'test', 'completed', old_ts, old_ts) returning id into t_done;

  insert into chat_turns (session_id, turn_index, outcome, total_ms, created_at)
    values ('test-0007-plain', 0, 'answered', 1, old_ts);
  insert into turn_feedback (session_id, message_id, value, created_at, updated_at)
    values ('test-0007-plain', 'm1', 1, old_ts, old_ts);
  insert into analytics_events (session_id, name, created_at)
    values ('test-0007-plain', 'chat_opened', old_ts);
  insert into audit_log (actor, source, action, entity_type, entity_id, before)
    values ('test', 'admin_ui', 'lead.update', 'lead', l_new::text, '{"owner_notes": "private"}');

  r := apply_retention(p_dry_run => true);
  if not exists (select 1 from conversations where id = c_plain) then
    raise exception 'dry run must not delete anything';
  end if;
  if (r->>'leads')::int < 1 or (r->>'conversations')::int < 1 then
    raise exception 'dry run should count the old enquiry and chat, got %', r;
  end if;

  r := apply_retention();
  if exists (select 1 from conversations where id = c_plain)  then raise exception 'old plain chat kept'; end if;
  if not exists (select 1 from conversations where id = c_won)    then raise exception 'chat of a purchase deleted'; end if;
  if not exists (select 1 from conversations where id = c_repair) then raise exception 'chat of a repair deleted'; end if;
  if not exists (select 1 from conversations where id = c_recent) then raise exception 'recent chat deleted'; end if;
  if exists (select 1 from leads where id = l_new)       then raise exception 'old enquiry kept'; end if;
  if not exists (select 1 from leads where id = l_won)   then raise exception 'purchase deleted'; end if;
  if exists (select 1 from tickets where id = t_cancel)  then raise exception 'old cancelled request kept'; end if;
  if not exists (select 1 from tickets where id = t_done) then raise exception 'repair record deleted'; end if;
  if exists (select 1 from chat_turns where session_id = 'test-0007-plain')       then raise exception 'old chat turn kept'; end if;
  if exists (select 1 from turn_feedback where session_id = 'test-0007-plain')    then raise exception 'old rating kept'; end if;
  if exists (select 1 from analytics_events where session_id = 'test-0007-plain') then raise exception 'old event kept'; end if;
  if exists (select 1 from audit_log where entity_id = l_new::text and before is not null) then
    raise exception 'audit details of a deleted lead kept';
  end if;
  if not exists (select 1 from audit_log where action = 'retention.apply' and after = r) then
    raise exception 'retention run not logged';
  end if;

  begin
    perform apply_retention(interval '1 day');
    raise exception 'tiny retention accepted';
  exception when raise_exception then
    if sqlerrm = 'tiny retention accepted' then raise; end if;
  end;

  -- ------------------------------------------------------- customer requests
  insert into conversations (session_id, customer_phone) values ('test-0007-person', '+919999900002')
    returning id into c_person;
  insert into leads (conversation_id, customer_name, customer_phone)
    values (c_person, 'Test Person', '+919999900002') returning id into l_person;
  insert into tickets (customer_name, customer_phone, device_type, problem_description)
    values ('Test Person', '+919999900002', 'printer', 'test') returning id into t_person;
  insert into chat_turns (session_id, conversation_id, turn_index, outcome, total_ms)
    values ('test-0007-person', c_person, 0, 'answered', 1);
  insert into turn_feedback (session_id, message_id, value) values ('test-0007-person', 'm1', -1);
  insert into analytics_events (session_id, name) values ('test-0007-person', 'chat_opened');

  exported := export_personal_data('+919999900002');
  if jsonb_array_length(exported->'leads') <> 1 or jsonb_array_length(exported->'tickets') <> 1
     or jsonb_array_length(exported->'conversations') <> 1 or jsonb_array_length(exported->'answer_ratings') <> 1 then
    raise exception 'export incomplete: %', exported;
  end if;

  r := delete_personal_data('+919999900002');
  if exists (select 1 from leads where id = l_person)            then raise exception 'lead not erased'; end if;
  if exists (select 1 from tickets where id = t_person)          then raise exception 'ticket not erased'; end if;
  if exists (select 1 from conversations where id = c_person)    then raise exception 'chat not erased'; end if;
  if exists (select 1 from chat_turns where session_id = 'test-0007-person')       then raise exception 'turns not erased'; end if;
  if exists (select 1 from turn_feedback where session_id = 'test-0007-person')    then raise exception 'ratings not erased'; end if;
  if exists (select 1 from analytics_events where session_id = 'test-0007-person') then raise exception 'events not erased'; end if;

  begin
    perform delete_personal_data('not-a-phone');
    raise exception 'invalid phone accepted';
  exception when raise_exception then
    if sqlerrm = 'invalid phone accepted' then raise; end if;
  end;

  raise notice '0007 data protection: all checks passed';
end;
$$;

rollback;
