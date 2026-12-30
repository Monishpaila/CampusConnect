-- Run this complete script in the Supabase SQL editor after confirming
-- events.capacity/status and registrations.event_id/user_id UUID columns.
-- The unique index protects duplicate registrations across all API clients.
create unique index if not exists registrations_event_user_unique
  on public.registrations (event_id, user_id);

-- The Flask API uses the Supabase publishable key and intentionally has no
-- authentication layer. Permit the app's public event CRUD operations. These
-- policies are required when RLS is enabled; the grants are required either way.
grant insert, update, delete on table public.events to anon, authenticated;
drop policy if exists campusconnect_events_insert on public.events;
drop policy if exists campusconnect_events_update on public.events;
drop policy if exists campusconnect_events_delete on public.events;
create policy campusconnect_events_insert on public.events
  for insert to anon, authenticated with check (true);
create policy campusconnect_events_update on public.events
  for update to anon, authenticated using (true) with check (true);
create policy campusconnect_events_delete on public.events
  for delete to anon, authenticated using (true);

-- Event deletion also removes its registrations in the Flask API.
grant delete on table public.registrations to anon, authenticated;
drop policy if exists campusconnect_registrations_delete on public.registrations;
create policy campusconnect_registrations_delete on public.registrations
  for delete to anon, authenticated using (true);

-- Drop first so this script can correct parameter names/order on an existing
-- function. PostgREST resolves RPCs using their named arguments.
drop function if exists public.register_for_event(uuid, uuid);
drop function if exists public.deregister_from_event(uuid, uuid);

create function public.register_for_event(p_event_id uuid, p_user_id uuid)
returns public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  event_row public.events%rowtype;
  reg public.registrations%rowtype;
  attendee_count bigint;
begin
  select * into event_row from public.events where id = p_event_id for update;
  if not found then raise exception 'Event not found' using errcode = 'P0002'; end if;
  if lower(coalesce(event_row.status::text, '')) in ('closed', 'completed', 'cancelled') then
    raise exception 'Registration is closed for this event' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.registrations where event_id = p_event_id and user_id = p_user_id) then
    raise exception 'User is already registered for this event' using errcode = '23505';
  end if;
  if event_row.capacity is not null then
    select count(*) into attendee_count from public.registrations where event_id = p_event_id;
    if attendee_count >= event_row.capacity then
      raise exception 'Event capacity has been reached' using errcode = 'P0001';
    end if;
  end if;
  insert into public.registrations (user_id, event_id) values (p_user_id, p_event_id) returning * into reg;
  return reg;
end;
$$;

create function public.deregister_from_event(p_event_id uuid, p_user_id uuid)
returns public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare reg public.registrations%rowtype;
begin
  delete from public.registrations where user_id = p_user_id and event_id = p_event_id returning * into reg;
  if not found then raise exception 'Registration not found' using errcode = 'P0002'; end if;
  return reg;
end;
$$;

grant execute on function public.register_for_event(uuid, uuid) to anon, authenticated;
grant execute on function public.deregister_from_event(uuid, uuid) to anon, authenticated;

-- Make the new named signatures immediately visible to PostgREST RPC calls.
notify pgrst, 'reload schema';
