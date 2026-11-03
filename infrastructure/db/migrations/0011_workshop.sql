-- ============================================================================
-- 0011 — Workshop assistant: diagnosis jobs, suggestions, repair records
--   (design: docs/03-design/workshop-assistant-design.md, ADR-016)
--   workshop_jobs          one diagnosis per job (owner-only), optional Inbox ticket
--   workshop_suggestions   the causes shown per answer and the owner's taps
--   repair_records         confirmed outcomes = shop memory (device and problem
--                          only, never customer details)
--   search_repair_records  memory search: meaning (pgvector) plus model-number
--                          similarity (pg_trgm)
--   export_personal_data   now also returns a customer's workshop jobs
--   Deleting a customer's data deletes their tickets, which deletes the linked
--   jobs; the anonymised records stay, unlinked.
--   Access: service role only (RLS on, no policies), like 0005/0006/0007/0010.
--   Run in: Supabase SQL Editor (paste the whole file, click Run). Idempotent.
--   Requires 0001 (vector, pg_trgm, tg_set_updated_at), 0007 (pg_cron).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists workshop_jobs (
  id               uuid primary key default uuid_generate_v4(),
  ticket_id        uuid references tickets(id) on delete cascade,
  device_type      device_type,
  brand_model      text check (char_length(brand_model) <= 120),
  symptom          text check (char_length(symptom) <= 500),
  status           text not null default 'open' check (status in ('open', 'closed')),
  messages         jsonb not null default '[]',
  evidence         jsonb not null default '[]',
  asked_clarifying boolean not null default false,
  first_trace_id   text check (char_length(first_trace_id) <= 64),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists workshop_suggestions (
  id          uuid primary key default uuid_generate_v4(),
  job_id      uuid not null references workshop_jobs(id) on delete cascade,
  round       smallint not null check (round >= 1),
  rank        smallint not null check (rank between 1 and 3),
  cause       text not null check (char_length(cause) <= 200),
  check_step  text not null check (char_length(check_step) <= 400),
  warning     text check (char_length(warning) <= 300),
  sources     jsonb not null default '[]',
  outcome     text check (outcome in ('found', 'ruled_out')),
  created_at  timestamptz not null default now()
);

create table if not exists repair_records (
  id              uuid primary key default uuid_generate_v4(),
  job_id          uuid references workshop_jobs(id) on delete set null,
  device_type     device_type not null,
  brand_model     text not null check (char_length(brand_model) between 1 and 120),
  symptom         text not null check (char_length(symptom) between 1 and 500),
  root_cause      text not null check (char_length(root_cause) between 1 and 300),
  fix             text not null check (char_length(fix) between 1 and 300),
  parts           text[] not null default '{}',
  ruled_out       text[] not null default '{}',
  helped          jsonb not null default '[]',
  suggested_rank  smallint check (suggested_rank between 1 and 3),
  embedding       vector(768) not null,
  confirmed_at    timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- One record per job: a double-tapped Confirm can't create two.
create unique index if not exists uq_repair_records_job
  on repair_records (job_id) where job_id is not null;
create index if not exists idx_workshop_suggestions_job
  on workshop_suggestions (job_id, round, rank);
create index if not exists idx_workshop_jobs_open
  on workshop_jobs (updated_at desc) where status = 'open';
create index if not exists idx_repair_records_model_trgm
  on repair_records using gin (brand_model gin_trgm_ops);

drop trigger if exists trg_workshop_jobs_updated_at on workshop_jobs;
create trigger trg_workshop_jobs_updated_at
  before update on workshop_jobs
  for each row execute function tg_set_updated_at();

drop trigger if exists trg_repair_records_updated_at on repair_records;
create trigger trg_repair_records_updated_at
  before update on repair_records
  for each row execute function tg_set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Shop memory search
-- ----------------------------------------------------------------------------

-- shortcut: the combined score scans every record; fine below ~50k records, add an ANN prefilter beyond that
create or replace function search_repair_records(
  query_embedding  vector(768),
  query_text       text,
  match_threshold  float,
  model_weight     float,
  match_count      int
)
returns table (
  id              uuid,
  job_id          uuid,
  device_type     device_type,
  brand_model     text,
  symptom         text,
  root_cause      text,
  fix             text,
  parts           text[],
  ruled_out       text[],
  helped          jsonb,
  suggested_rank  smallint,
  confirmed_at    timestamptz,
  updated_at      timestamptz,
  similarity      float,
  model_match     float
)
language sql
stable
set search_path = public, extensions
as $$
  select
    r.id, r.job_id, r.device_type, r.brand_model, r.symptom, r.root_cause, r.fix,
    r.parts, r.ruled_out, r.helped, r.suggested_rank, r.confirmed_at, r.updated_at,
    (1 - (r.embedding <=> query_embedding))::float as similarity,
    word_similarity(lower(r.brand_model), lower(query_text))::float as model_match
  from repair_records r
  where (1 - (r.embedding <=> query_embedding)) >= match_threshold
  order by
    (1 - (r.embedding <=> query_embedding))
      + model_weight * word_similarity(lower(r.brand_model), lower(query_text)) desc
  limit match_count;
$$;

-- ----------------------------------------------------------------------------
-- 3. Access: service role only
-- ----------------------------------------------------------------------------

alter table workshop_jobs        enable row level security;
alter table workshop_suggestions enable row level security;
alter table repair_records       enable row level security;

revoke all on workshop_jobs, workshop_suggestions, repair_records from public, anon, authenticated;
grant select, insert, update, delete on workshop_jobs, workshop_suggestions, repair_records to service_role;

revoke all on function search_repair_records(vector, text, float, float, int) from public, anon, authenticated;
grant execute on function search_repair_records(vector, text, float, float, int) to service_role;

-- ----------------------------------------------------------------------------
-- 4. Retention: jobs go after 60 days without activity; records stay (job_id
--    set to null). Daily at 03:25 IST (21:55 UTC), after the other jobs.
-- ----------------------------------------------------------------------------

select cron.schedule(
  'infotech-workshop-retention',
  '55 21 * * *',
  $cron$delete from public.workshop_jobs where updated_at < now() - interval '60 days'$cron$
);

-- ----------------------------------------------------------------------------
-- 5. Customer data requests: the export also lists the customer's workshop
--    jobs (0007 body unchanged, plus 'workshop_jobs'). Deletion needs no
--    change: deleting the tickets deletes their jobs (on delete cascade).
-- ----------------------------------------------------------------------------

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
                        from turn_feedback f where f.session_id = any(sessions)),
    'workshop_jobs', (select coalesce(jsonb_agg(jsonb_build_object(
                          'id', j.id, 'created_at', j.created_at, 'device_type', j.device_type,
                          'brand_model', j.brand_model, 'symptom', j.symptom, 'messages', j.messages,
                          'root_cause', r.root_cause, 'fix', r.fix)
                        order by j.created_at), '[]')
                        from workshop_jobs j
                        join tickets t on t.id = j.ticket_id
                        left join repair_records r on r.job_id = j.id
                        where t.customer_phone = p_phone)
  );
end;
$$;

revoke execute on function export_personal_data(text) from public, anon, authenticated;
grant  execute on function export_personal_data(text) to service_role;

-- Verify:
--   select count(*) from repair_records;                              -- 0
--   select jobname, schedule from cron.job where jobname like 'infotech-%';
--                                                                      -- includes infotech-workshop-retention
--   Then run infrastructure/db/tests/0011_workshop.test.sql.
