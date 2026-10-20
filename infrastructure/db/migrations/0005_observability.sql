-- ============================================================================
-- InfoTech-Next — Migration 0005: observability & KPIs (INF-099)
-- ============================================================================
-- Target: Supabase Postgres 15+
-- Run in: Supabase SQL Editor (paste the whole file, click Run). Idempotent.
--
-- First-party record behind every published KPI (see ADR-011 and
-- docs/05-planning/kpi-definitions.md):
--   chat_turns            one row per customer message processed
--   analytics_events      product events (chat opened, WhatsApp clicked, …)
--   turn_feedback         👍/👎 per assistant answer
--   lead_status_history   every lead status change   (DB trigger)
--   ticket_status_history every ticket status change (DB trigger)
--   conversations.classified_intent  filled by the nightly classifier
--   v_conversation_outcomes, v_daily_turns   KPI views
--
-- Privacy: no IP addresses anywhere; sessions are anonymous browser ids.
-- Access: service role only. RLS is enabled with no policies, and the
-- views run with the caller's privileges (security_invoker) and are
-- revoked from anon/authenticated — views otherwise bypass RLS.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. chat_turns
-- ----------------------------------------------------------------------------

create table if not exists chat_turns (
  id                  uuid primary key default uuid_generate_v4(),
  session_id          text not null check (char_length(session_id) between 8 and 100),
  conversation_id     uuid references conversations(id) on delete set null,
  message_id          text check (char_length(message_id) <= 100),
  turn_index          int  not null check (turn_index >= 0),
  created_at          timestamptz not null default now(),
  locale              lang_code,              -- site language the visitor chose
  language            lang_code,              -- language the assistant replied in
  outcome             text not null check (outcome in ('answered', 'error', 'offline_fallback', 'aborted')),
  model_id            text,                   -- model that produced the final step
  models_used         text[] not null default '{}',
  failover_count      int  not null default 0 check (failover_count >= 0),
  step_count          int  not null default 0 check (step_count >= 0),
  tools               text[] not null default '{}',
  first_token_ms      int  check (first_token_ms >= 0),
  total_ms            int  not null check (total_ms >= 0),
  input_tokens        int  check (input_tokens >= 0),
  output_tokens       int  check (output_tokens >= 0),
  cached_input_tokens int  check (cached_input_tokens >= 0),
  reasoning_tokens    int  check (reasoning_tokens >= 0),
  prompt_version      text,
  cache_hit           boolean not null default false,
  trace_id            text,
  error_kind          text check (char_length(error_kind) <= 60)  -- error class only, never a message
);

create index if not exists idx_chat_turns_created      on chat_turns (created_at desc);
create index if not exists idx_chat_turns_conversation on chat_turns (conversation_id);
create index if not exists idx_chat_turns_message      on chat_turns (session_id, message_id);

-- ----------------------------------------------------------------------------
-- 2. analytics_events
-- ----------------------------------------------------------------------------

create table if not exists analytics_events (
  id          uuid primary key default uuid_generate_v4(),
  created_at  timestamptz not null default now(),
  session_id  text not null check (char_length(session_id) between 8 and 100),
  name        text not null check (name ~ '^[a-z][a-z_]{2,39}$'),
  surface     text check (surface ~ '^[a-z][a-z_]{1,29}$'),
  properties  jsonb not null default '{}'::jsonb check (octet_length(properties::text) <= 2000)
);

create index if not exists idx_analytics_events_created on analytics_events (created_at desc);
create index if not exists idx_analytics_events_name    on analytics_events (name, created_at desc);
create index if not exists idx_analytics_events_session on analytics_events (session_id);

-- ----------------------------------------------------------------------------
-- 3. turn_feedback — one vote per answer, changeable
-- ----------------------------------------------------------------------------

create table if not exists turn_feedback (
  id          uuid primary key default uuid_generate_v4(),
  session_id  text not null check (char_length(session_id) between 8 and 100),
  message_id  text not null check (char_length(message_id) between 1 and 100),
  value       smallint not null check (value in (-1, 1)),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (session_id, message_id)
);

drop trigger if exists trg_turn_feedback_updated_at on turn_feedback;
create trigger trg_turn_feedback_updated_at
  before update on turn_feedback
  for each row execute function tg_set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Status history — written by triggers, so every change is captured no
--    matter where it comes from (inbox, agent, SQL editor).
-- ----------------------------------------------------------------------------

create table if not exists lead_status_history (
  id           uuid primary key default uuid_generate_v4(),
  lead_id      uuid not null references leads(id) on delete cascade,
  from_status  lead_status,
  to_status    lead_status not null,
  changed_at   timestamptz not null default now(),
  backfilled   boolean not null default false
);
create index if not exists idx_lead_status_history_lead on lead_status_history (lead_id, changed_at);

create table if not exists ticket_status_history (
  id           uuid primary key default uuid_generate_v4(),
  ticket_id    uuid not null references tickets(id) on delete cascade,
  from_status  ticket_status,
  to_status    ticket_status not null,
  changed_at   timestamptz not null default now(),
  backfilled   boolean not null default false
);
create index if not exists idx_ticket_status_history_ticket on ticket_status_history (ticket_id, changed_at);

create or replace function tg_record_lead_status() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    insert into lead_status_history (lead_id, from_status, to_status) values (new.id, null, new.status);
  elsif new.status is distinct from old.status then
    insert into lead_status_history (lead_id, from_status, to_status) values (new.id, old.status, new.status);
  end if;
  return new;
end $$;

create or replace function tg_record_ticket_status() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    insert into ticket_status_history (ticket_id, from_status, to_status) values (new.id, null, new.status);
  elsif new.status is distinct from old.status then
    insert into ticket_status_history (ticket_id, from_status, to_status) values (new.id, old.status, new.status);
  end if;
  return new;
end $$;

drop trigger if exists trg_leads_status_history on leads;
create trigger trg_leads_status_history
  after insert or update of status on leads
  for each row execute function tg_record_lead_status();

drop trigger if exists trg_tickets_status_history on tickets;
create trigger trg_tickets_status_history
  after insert or update of status on tickets
  for each row execute function tg_record_ticket_status();

-- Backfill: one row per existing lead/ticket with its current status as of
-- creation. Marked `backfilled` — the real transition time is unknown.
insert into lead_status_history (lead_id, from_status, to_status, changed_at, backfilled)
select l.id, null, l.status, l.created_at, true
from leads l
where not exists (select 1 from lead_status_history h where h.lead_id = l.id);

insert into ticket_status_history (ticket_id, from_status, to_status, changed_at, backfilled)
select t.id, null, t.status, t.created_at, true
from tickets t
where not exists (select 1 from ticket_status_history h where h.ticket_id = t.id);

-- ----------------------------------------------------------------------------
-- 5. conversations — nightly intent classification (separate from
--    detected_intent, which the agent sets only when it creates a lead or
--    ticket and would make capture rates circular).
-- ----------------------------------------------------------------------------

alter table conversations add column if not exists classified_intent    intent_type;
alter table conversations add column if not exists intent_confidence    real check (intent_confidence between 0 and 1);
alter table conversations add column if not exists intent_classified_at timestamptz;

-- ----------------------------------------------------------------------------
-- 6. KPI views (definitions: docs/05-planning/kpi-definitions.md)
-- ----------------------------------------------------------------------------

create or replace view v_conversation_outcomes with (security_invoker = true) as
select
  c.id                  as conversation_id,
  c.session_id,
  c.created_at,
  c.language,
  c.classified_intent,
  count(t.id)                                                          as turns,
  count(t.id) filter (where t.outcome = 'answered')                    as answered_turns,
  count(t.id) filter (where t.outcome in ('error', 'offline_fallback')) as failed_turns,
  min(t.created_at)                                                    as first_turn_at,
  exists (
    select 1 from analytics_events e
    where e.session_id = c.session_id and e.name = 'escalation_clicked' and e.surface = 'chat'
  )                                                                    as escalated,
  exists (select 1 from leads l   where l.conversation_id = c.id)      as has_lead,
  exists (select 1 from tickets k where k.conversation_id = c.id)      as has_ticket
from conversations c
left join chat_turns t on t.conversation_id = c.id
group by c.id;

create or replace view v_daily_turns with (security_invoker = true) as
select
  (t.created_at at time zone coalesce(
     (select s.time_zone from shop_settings s where s.id = 'default'), 'UTC'))::date as day,
  count(*)                                                     as turns,
  count(*) filter (where t.outcome = 'answered')               as answered,
  count(*) filter (where t.outcome = 'error')                  as errors,
  count(*) filter (where t.outcome = 'offline_fallback')       as offline_fallbacks,
  count(*) filter (where t.outcome = 'aborted')                as aborted,
  count(*) filter (where t.failover_count > 0)                 as failover_turns,
  count(*) filter (where t.cache_hit)                          as cache_hits,
  percentile_cont(0.5)  within group (order by t.first_token_ms) filter (where t.outcome = 'answered') as p50_first_token_ms,
  percentile_cont(0.95) within group (order by t.first_token_ms) filter (where t.outcome = 'answered') as p95_first_token_ms,
  percentile_cont(0.5)  within group (order by t.total_ms)       filter (where t.outcome = 'answered') as p50_total_ms,
  percentile_cont(0.95) within group (order by t.total_ms)       filter (where t.outcome = 'answered') as p95_total_ms,
  coalesce(sum(t.input_tokens), 0)                             as input_tokens,
  coalesce(sum(t.output_tokens), 0)                            as output_tokens
from chat_turns t
group by 1;

-- ----------------------------------------------------------------------------
-- 7. Access control
-- ----------------------------------------------------------------------------

alter table chat_turns            enable row level security;
alter table analytics_events      enable row level security;
alter table turn_feedback         enable row level security;
alter table lead_status_history   enable row level security;
alter table ticket_status_history enable row level security;

revoke all on chat_turns, analytics_events, turn_feedback,
              lead_status_history, ticket_status_history,
              v_conversation_outcomes, v_daily_turns
  from anon, authenticated;
