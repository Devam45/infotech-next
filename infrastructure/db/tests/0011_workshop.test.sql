-- ============================================================================
-- Test for migration 0011 (workshop assistant tables, memory search, privacy).
-- Safe to run on any database, including production: everything happens
-- inside one transaction that is ROLLED BACK at the end — nothing is kept.
--
-- Run in: Supabase SQL Editor, after 0011. Expected result:
--   NOTICE  0011 workshop: all checks passed
-- Any failed check raises an error naming it (and still rolls back).
-- ============================================================================

begin;

do $$
declare
  flat      vector(768) := array_fill(0.5, array[768])::vector;
  ortho     vector(768);
  t_id      uuid;
  j_id      uuid;
  r_hp      uuid;
  r_dell    uuid;
  r_ortho   uuid;
  first_id  uuid;
  n         int;
  tbl       text;
  who       text;
begin
  -- Orthogonal to `flat`: alternating +1 / -1.
  select array_agg(case when i % 2 = 0 then 1 else -1 end)::vector
    into ortho from generate_series(1, 768) as i;

  -- 1. Customers' roles can't read any workshop table
  foreach tbl in array array['workshop_jobs', 'workshop_suggestions', 'repair_records'] loop
    foreach who in array array['anon', 'authenticated'] loop
      if has_table_privilege(who, 'public.' || tbl, 'select') then
        raise exception 'check 1 failed: % can read %', who, tbl;
      end if;
    end loop;
  end loop;

  -- 2. Same meaning, different models: the model named in the text ranks first
  insert into repair_records (device_type, brand_model, symptom, root_cause, fix, embedding)
    values ('laptop', 'Dell Inspiron 3511', 'test-0011 no power', 'test', 'test', flat)
    returning id into r_dell;
  insert into repair_records (device_type, brand_model, symptom, root_cause, fix, embedding)
    values ('laptop', 'HP 15s-fq5111TU', 'test-0011 no power', 'test', 'test', flat)
    returning id into r_hp;
  select s.id into first_id
    from search_repair_records(flat, 'hp 15s fq5111tu dead', 0.5, 0.5, 50) with ordinality as s
    where s.id in (r_hp, r_dell)
    order by s.ordinality
    limit 1;
  if first_id is distinct from r_hp then
    raise exception 'check 2 failed: the record for the model in the text should rank first';
  end if;

  -- 3. An unrelated record stays below the similarity threshold
  insert into repair_records (device_type, brand_model, symptom, root_cause, fix, embedding)
    values ('laptop', 'Lenovo IdeaPad 3', 'test-0011 flicker', 'test', 'test', ortho)
    returning id into r_ortho;
  select count(*) into n
    from search_repair_records(flat, 'lenovo ideapad 3', 0.5, 0.5, 50) s
    where s.id = r_ortho;
  if n <> 0 then
    raise exception 'check 3 failed: an unrelated record passed the threshold';
  end if;

  -- Ticket → job → record
  insert into tickets (customer_name, customer_phone, device_type, problem_description)
    values ('Test 0011', '+919999900011', 'laptop', 'test-0011')
    returning id into t_id;
  insert into workshop_jobs (ticket_id, device_type, brand_model, symptom)
    values (t_id, 'laptop', 'HP 15s-fq5111TU', 'test-0011')
    returning id into j_id;
  update repair_records set job_id = j_id where id = r_hp;

  -- 7. The customer's data export includes the job
  if jsonb_array_length(export_personal_data('+919999900011') -> 'workshop_jobs') <> 1 then
    raise exception 'check 7 failed: the export should list the customer''s workshop job';
  end if;

  -- 5. One record per job
  begin
    insert into repair_records (job_id, device_type, brand_model, symptom, root_cause, fix, embedding)
      values (j_id, 'laptop', 'HP 15s-fq5111TU', 'test-0011', 'test', 'test', flat);
    raise exception 'check 5 failed: a second record for one job was accepted';
  exception when unique_violation then
    null;
  end;

  -- 4. Deleting the ticket deletes the job; the record stays, unlinked
  delete from tickets where id = t_id;
  if exists (select 1 from workshop_jobs where id = j_id) then
    raise exception 'check 4 failed: the job survived its ticket';
  end if;
  if (select job_id from repair_records where id = r_hp) is not null then
    raise exception 'check 4 failed: the record still points at the deleted job';
  end if;

  -- 6. Retention job scheduled
  if not exists (select 1 from cron.job where jobname = 'infotech-workshop-retention') then
    raise exception 'check 6 failed: infotech-workshop-retention is not scheduled';
  end if;

  raise notice '0011 workshop: all checks passed';
end $$;

rollback;
