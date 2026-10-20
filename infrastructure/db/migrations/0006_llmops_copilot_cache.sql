-- ============================================================================
-- InfoTech-Next — Migration 0006: LLMOps, owner copilot, semantic cache
-- ============================================================================
-- Target: Supabase Postgres 15+ with pgvector. Requires 0005.
-- Run in: Supabase SQL Editor (paste the whole file, click Run). Idempotent.
--
--   chat_turns.agent_mode / agent_route   single- vs multi-agent experiment
--   semantic_cache + match_semantic_cache  reuse answers to repeat questions
--   turn_quality_scores                    nightly AI-graded answer quality
--   copilot_actions                        owner-copilot proposals awaiting approval
--   audit_log                              every admin / copilot change
--
-- Access: service role only (RLS on, no policies; functions revoked from
-- anon/authenticated).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Multi-agent experiment columns
-- ----------------------------------------------------------------------------

alter table chat_turns add column if not exists agent_mode  text check (agent_mode in ('single', 'multi'));
alter table chat_turns add column if not exists agent_route text check (char_length(agent_route) <= 40);

-- ----------------------------------------------------------------------------
-- 2. Semantic cache
-- ----------------------------------------------------------------------------

create table if not exists semantic_cache (
  id                 uuid primary key default uuid_generate_v4(),
  language           lang_code not null,
  question           text not null check (char_length(question) <= 1000),
  answer             text not null check (char_length(answer) <= 8000),
  embedding          vector(768) not null,
  source_message_id  text check (char_length(source_message_id) <= 100),
  hit_count          int  not null default 0,
  last_hit_at        timestamptz,
  created_at         timestamptz not null default now(),
  expires_at         timestamptz not null
);

create index if not exists idx_semantic_cache_embedding
  on semantic_cache using hnsw (embedding vector_cosine_ops);
create index if not exists idx_semantic_cache_expires on semantic_cache (expires_at);

create or replace function match_semantic_cache(
  query_embedding  vector(768),
  match_language   lang_code,
  match_threshold  float default 0.9,
  match_count      int   default 3
)
returns table (id uuid, question text, answer text, similarity float)
language plpgsql
stable
as $$
begin
  return query
  select
    c.id,
    c.question,
    c.answer,
    (1 - (c.embedding <=> query_embedding))::float as similarity
  from semantic_cache c
  where
    c.language = match_language
    and c.expires_at > now()
    and (1 - (c.embedding <=> query_embedding)) > match_threshold
  order by c.embedding <=> query_embedding
  limit match_count;
end $$;

create or replace function record_semantic_cache_hit(p_id uuid)
returns void
language sql
as $$
  update semantic_cache set hit_count = hit_count + 1, last_hit_at = now() where id = p_id;
$$;

-- ----------------------------------------------------------------------------
-- 3. AI-graded answer quality (nightly sample)
-- ----------------------------------------------------------------------------

create table if not exists turn_quality_scores (
  id              uuid primary key default uuid_generate_v4(),
  turn_id         uuid not null references chat_turns(id) on delete cascade,
  evaluator       text not null check (char_length(evaluator) <= 60),
  overall         smallint not null check (overall between 1 and 5),
  grounded        boolean not null,
  language_match  boolean not null,
  policy_ok       boolean not null,
  reasoning       text check (char_length(reasoning) <= 1000),
  judge_model     text,
  created_at      timestamptz not null default now(),
  unique (turn_id, evaluator)
);
create index if not exists idx_turn_quality_created on turn_quality_scores (created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Owner copilot proposals
-- ----------------------------------------------------------------------------

create table if not exists copilot_actions (
  id           uuid primary key default uuid_generate_v4(),
  created_at   timestamptz not null default now(),
  actor        text not null check (char_length(actor) <= 200),
  kind         text not null check (kind ~ '^[a-z][a-z_]{2,39}$'),
  summary      text not null check (char_length(summary) <= 500),
  payload      jsonb not null check (octet_length(payload::text) <= 20000),
  status       text not null default 'proposed'
               check (status in ('proposed', 'approved', 'rejected', 'failed', 'expired')),
  decided_at   timestamptz,
  decided_by   text check (char_length(decided_by) <= 200),
  result       jsonb,
  error        text check (char_length(error) <= 1000)
);
create index if not exists idx_copilot_actions_status on copilot_actions (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Audit log
-- ----------------------------------------------------------------------------

create table if not exists audit_log (
  id                 uuid primary key default uuid_generate_v4(),
  created_at         timestamptz not null default now(),
  actor              text not null check (char_length(actor) <= 200),
  source             text not null check (source in ('admin_ui', 'copilot', 'agent', 'system')),
  action             text not null check (action ~ '^[a-z][a-z_.]{2,59}$'),
  entity_type        text not null check (entity_type ~ '^[a-z][a-z_]{1,39}$'),
  entity_id          text check (char_length(entity_id) <= 100),
  before             jsonb,
  after              jsonb,
  copilot_action_id  uuid references copilot_actions(id) on delete set null
);
create index if not exists idx_audit_log_created on audit_log (created_at desc);
create index if not exists idx_audit_log_entity  on audit_log (entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 6. Access control
-- ----------------------------------------------------------------------------

alter table semantic_cache       enable row level security;
alter table turn_quality_scores  enable row level security;
alter table copilot_actions      enable row level security;
alter table audit_log            enable row level security;

revoke all on semantic_cache, turn_quality_scores, copilot_actions, audit_log
  from anon, authenticated;
revoke all on function match_semantic_cache(vector, lang_code, float, int) from public, anon, authenticated;
revoke all on function record_semantic_cache_hit(uuid) from public, anon, authenticated;
grant execute on function match_semantic_cache(vector, lang_code, float, int) to service_role;
grant execute on function record_semantic_cache_hit(uuid) to service_role;
