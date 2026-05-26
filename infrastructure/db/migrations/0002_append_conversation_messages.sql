-- Atomic message append for conversations.
-- Concatenates new messages onto the existing jsonb array in a single
-- statement, so concurrent appends cannot lose updates.

-- Drop the old version (it returns `conversations`, can't be replaced in place)
drop function if exists append_conversation_messages(uuid, jsonb);

create or replace function append_conversation_messages(
  p_id uuid,
  p_messages jsonb
)
returns setof conversations
language sql
as $$
  update conversations
  set messages = messages || p_messages,
      message_count = message_count + jsonb_array_length(p_messages),
      updated_at = now()
  where id = p_id
  returning *;
$$;

grant execute on function append_conversation_messages(uuid, jsonb) to service_role;
grant execute on function append_conversation_messages(uuid, jsonb) to authenticated;