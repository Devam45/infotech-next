-- ============================================================================
-- InfoTech-Next — Migration 0007: data protection (DPDP Act 2023)
-- ============================================================================
-- Target: Supabase Postgres 15+ with pg_cron enabled (Database → Extensions).
-- Requires 0005 and 0006. Run in: Supabase SQL Editor. Idempotent.
--
--   apply_retention()        deletes what the privacy policy says we delete
--                            after 12 months; scheduled nightly by pg_cron
--   export_personal_data()   everything we hold for one phone number
--   delete_personal_data()   erase it (customer deletion request)
--   leads/tickets.consent_notice_version   which consent notice was shown
--
-- Privacy policy, "How long we keep it":
--   chats and enquiries that didn't lead to a purchase → 12 months
--   usage events and answer ratings                    → 12 months
--   customer records (purchases, repairs)              → kept
--
-- Access: service role only (functions revoked from anon/authenticated).
-- ============================================================================

create extension if not exists pg_cron;

-- ----------------------------------------------------------------------------
-- 1. Consent record on captured leads and tickets
-- ----------------------------------------------------------------------------

alter table leads   add column if not exists consent_notice_version text
  check (char_length(consent_notice_version) <= 40);
alter table tickets add column if not exists consent_notice_version text
  check (char_length(consent_notice_version) <= 40);

-- ----------------------------------------------------------------------------
-- 2. Retention
-- ----------------------------------------------------------------------------

create or replace function apply_retention(
  p_retention interval default interval '12 months',
  p_dry_run   boolean  default false
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  cutoff        timestamptz := now() - p_retention;
  lead_ids      text[];
  ticket_ids    text[];
  n_convs       int;
  n_turns       int;
  n_feedback    int;
  n_events      int;
  result        jsonb;
begin
  -- Guard against an accidental wipe (e.g. a call with interval '0').
  if p_retention < interval '1 month' then
    raise exception 'retention must be at least 1 month, got %', p_retention;
  end if;

  if p_dry_run then
    select array_agg(id::text) into lead_ids
      from leads where status <> 'won' and updated_at < cutoff;
    select array_agg(id::text) into ticket_ids
      from tickets where status = 'cancelled' and updated_at < cutoff;
    select count(*) into n_convs from conversations c
      where c.updated_at < cutoff
        and not exists (select 1 from leads l
                        where l.conversation_id = c.id and l.status = 'won')
        and not exists (select 1 from tickets t
                        where t.conversation_id = c.id and t.status <> 'cancelled');
    select count(*) into n_turns    from chat_turns       where created_at < cutoff;
    select count(*) into n_feedback from turn_feedback    where updated_at < cutoff;
    select count(*) into n_events   from analytics_events where created_at < cutoff;
  else
    -- Enquiries that didn't lead to a purchase.
    with d as (delete from leads where status <> 'won' and updated_at < cutoff returning id)
      select array_agg(id::text) into lead_ids from d;
    with d as (delete from tickets where status = 'cancelled' and updated_at < cutoff returning id)
      select array_agg(id::text) into ticket_ids from d;

    -- Chats, unless they are the context of a purchase or an active/completed repair.
    with d as (
      delete from conversations c
      where c.updated_at < cutoff
        and not exists (select 1 from leads l
                        where l.conversation_id = c.id and l.status = 'won')
        and not exists (select 1 from tickets t
                        where t.conversation_id = c.id and t.status <> 'cancelled')
      returning 1)
      select count(*) into n_convs from d;

    -- Usage events and answer ratings (quality scores cascade with chat_turns).
    with d as (delete from chat_turns where created_at < cutoff returning 1)
      select count(*) into n_turns from d;
    with d as (delete from turn_feedback where updated_at < cutoff returning 1)
      select count(*) into n_feedback from d;
    with d as (delete from analytics_events where created_at < cutoff returning 1)
      select count(*) into n_events from d;

    -- Keep the fact that a change happened, drop the personal details.
    update audit_log set before = null, after = null
      where (entity_type = 'lead'   and entity_id = any(coalesce(lead_ids,   '{}')))
         or (entity_type = 'ticket' and entity_id = any(coalesce(ticket_ids, '{}')));
  end if;

  result := jsonb_build_object(
    'dry_run',       p_dry_run,
    'cutoff',        cutoff,
    'leads',         coalesce(array_length(lead_ids, 1), 0),
    'tickets',       coalesce(array_length(ticket_ids, 1), 0),
    'conversations', n_convs,
    'chat_turns',    n_turns,
    'feedback',      n_feedback,
    'events',        n_events
  );

  if not p_dry_run then
    insert into audit_log (actor, source, action, entity_type, entity_id, after)
    values ('pg_cron', 'system', 'retention.apply', 'personal_data', null, result);
  end if;
  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Customer data requests (by normalized phone, e.g. +919876543210)
-- ----------------------------------------------------------------------------

-- Conversations that belong to a phone number: tagged with it, or linked
-- from one of its leads/tickets.
create or replace function personal_conversation_ids(p_phone text)
returns uuid[]
language sql stable
set search_path = public
as $$
  select coalesce(array_agg(distinct id), '{}') from (
    select id from conversations where customer_phone = p_phone
    union select conversation_id from leads   where customer_phone = p_phone and conversation_id is not null
    union select conversation_id from tickets where customer_phone = p_phone and conversation_id is not null
  ) ids;
$$;

create or replace function export_personal_data(p_phone text)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  conv_ids uuid[];
  sessions text[];
begin
  if p_phone !~ '^\+\d{10,15}$' then
    raise exception 'phone must be in international format';
  end if;
  conv_ids := personal_conversation_ids(p_phone);
  select coalesce(array_agg(distinct session_id), '{}') into sessions
    from conversations where id = any(conv_ids);

  return jsonb_build_object(
    'phone',         p_phone,
    'generated_at',  now(),
    'leads',         (select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at), '[]')
                        from leads l where l.customer_phone = p_phone),
    'tickets',       (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at), '[]')
                        from tickets t where t.customer_phone = p_phone),
    'conversations', (select coalesce(jsonb_agg(jsonb_build_object(
                          'id', c.id, 'created_at', c.created_at, 'language', c.language,
                          'customer_name', c.customer_name, 'messages', c.messages)
                        order by c.created_at), '[]')
                        from conversations c where c.id = any(conv_ids)),
    'answer_ratings', (select coalesce(jsonb_agg(jsonb_build_object(
                          'message_id', f.message_id, 'value', f.value, 'created_at', f.created_at)), '[]')
                        from turn_feedback f where f.session_id = any(sessions))
  );
end;
$$;

create or replace function delete_personal_data(p_phone text)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  conv_ids   uuid[];
  sessions   text[];
  lead_ids   text[];
  ticket_ids text[];
  n_convs    int;
  n_turns    int;
  n_feedback int;
  n_events   int;
begin
  if p_phone !~ '^\+\d{10,15}$' then
    raise exception 'phone must be in international format';
  end if;
  conv_ids := personal_conversation_ids(p_phone);
  select coalesce(array_agg(distinct session_id), '{}') into sessions
    from conversations where id = any(conv_ids);

  with d as (delete from leads where customer_phone = p_phone returning id)
    select array_agg(id::text) into lead_ids from d;
  with d as (delete from tickets where customer_phone = p_phone returning id)
    select array_agg(id::text) into ticket_ids from d;
  -- Device-linked usage records (random session id, no name) go too.
  with d as (delete from chat_turns
             where conversation_id = any(conv_ids) or session_id = any(sessions) returning 1)
    select count(*) into n_turns from d;
  with d as (delete from turn_feedback where session_id = any(sessions) returning 1)
    select count(*) into n_feedback from d;
  with d as (delete from analytics_events where session_id = any(sessions) returning 1)
    select count(*) into n_events from d;
  with d as (delete from conversations where id = any(conv_ids) returning 1)
    select count(*) into n_convs from d;

  update audit_log set before = null, after = null
    where (entity_type = 'lead'   and entity_id = any(coalesce(lead_ids,   '{}')))
       or (entity_type = 'ticket' and entity_id = any(coalesce(ticket_ids, '{}')));

  return jsonb_build_object(
    'leads',         coalesce(array_length(lead_ids, 1), 0),
    'tickets',       coalesce(array_length(ticket_ids, 1), 0),
    'conversations', n_convs,
    'chat_turns',    n_turns,
    'feedback',      n_feedback,
    'events',        n_events
  );
end;
$$;

revoke execute on function apply_retention(interval, boolean)  from public, anon, authenticated;
revoke execute on function personal_conversation_ids(text)     from public, anon, authenticated;
revoke execute on function export_personal_data(text)          from public, anon, authenticated;
revoke execute on function delete_personal_data(text)          from public, anon, authenticated;
grant  execute on function export_personal_data(text)          to service_role;
grant  execute on function delete_personal_data(text)          to service_role;
grant  execute on function apply_retention(interval, boolean)  to service_role;

-- ----------------------------------------------------------------------------
-- 4. Nightly schedule: 21:45 UTC = 03:15 IST (named job: re-running updates it)
-- ----------------------------------------------------------------------------

select cron.schedule('infotech-retention', '45 21 * * *', $cron$select public.apply_retention()$cron$);
