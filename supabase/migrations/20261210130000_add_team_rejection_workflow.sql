-- Secure team rejection workflow and keep approval validation aligned with
-- the 4–5 participant registration rule (leader included).

create table if not exists public.rejected_teams (
  team_code text primary key
    references public.registrations(team_code)
    on update cascade
    on delete cascade,
  rejected_by uuid references auth.users(id) on delete set null,
  rejected_at timestamptz not null default now()
);

alter table public.rejected_teams enable row level security;
revoke all on table public.rejected_teams from anon, authenticated;
grant select on table public.rejected_teams to authenticated;

drop policy if exists "Staff can read rejected teams" on public.rejected_teams;
create policy "Staff can read rejected teams"
on public.rejected_teams
for select
to authenticated
using (private.is_synapse_staff());

create or replace function private.sync_rejected_team_record()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $function$
begin
  if new.status = 'rejected' then
    insert into public.rejected_teams (team_code, rejected_by, rejected_at)
    values (new.team_code, auth.uid(), coalesce(new.updated_at, new.submitted_at, now()))
    on conflict (team_code) do update
      set rejected_by = coalesce(excluded.rejected_by, public.rejected_teams.rejected_by),
          rejected_at = excluded.rejected_at;

    delete from public.approved_teams where team_code = new.team_code;
  else
    delete from public.rejected_teams where team_code = new.team_code;
  end if;
  return new;
end;
$function$;

revoke all on function private.sync_rejected_team_record() from public, anon, authenticated;

drop trigger if exists sync_rejected_team_record on public.registrations;
create trigger sync_rejected_team_record
after insert or update of status on public.registrations
for each row
execute function private.sync_rejected_team_record();

create or replace function public.approve_synapse_team(p_team_code text)
returns public.registrations
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $function$
declare
  v_registration public.registrations;
begin
  if auth.uid() is null or not private.is_synapse_staff() then
    raise exception 'Not authorized to approve registrations';
  end if;

  select * into v_registration
  from public.registrations
  where team_code = upper(trim(p_team_code))
  for update;

  if not found then
    raise exception 'Registration not found';
  end if;

  if v_registration.status = 'rejected' then
    raise exception 'This team has already been rejected';
  end if;

  if jsonb_array_length(v_registration.members) not between 4 and 5 then
    raise exception 'A team must contain 4 or 5 participants including the leader';
  end if;

  if nullif(v_registration.payment_transaction_id, '') is null
     or nullif(v_registration.payment_screenshot_path, '') is null then
    raise exception 'Payment details are incomplete';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_registration.members) as member
    where nullif(trim(member->>'id_card_path'), '') is null
  ) then
    raise exception 'One or more ID proofs are missing';
  end if;

  insert into public.approved_teams(team_code, approved_by)
  values (v_registration.team_code, auth.uid())
  on conflict (team_code) do nothing;

  update public.registrations
  set status = 'approved', updated_at = now()
  where team_code = v_registration.team_code
  returning * into v_registration;

  return v_registration;
end;
$function$;

create or replace function public.reject_synapse_team(p_team_code text)
returns public.registrations
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $function$
declare
  v_registration public.registrations;
begin
  if auth.uid() is null or not private.is_synapse_staff() then
    raise exception 'Not authorized to reject registrations';
  end if;

  if nullif(trim(p_team_code), '') is null then
    raise exception 'A team code is required';
  end if;

  select * into v_registration
  from public.registrations
  where team_code = upper(trim(p_team_code))
  for update;

  if not found then
    raise exception 'Registration not found';
  end if;

  if v_registration.status = 'approved' then
    raise exception 'An approved team cannot be rejected';
  end if;

  if v_registration.status = 'rejected' then
    return v_registration;
  end if;

  update public.registrations
  set status = 'rejected', updated_at = now()
  where team_code = v_registration.team_code
  returning * into v_registration;

  return v_registration;
end;
$function$;

revoke all on function public.approve_synapse_team(text) from public, anon;
revoke all on function public.reject_synapse_team(text) from public, anon;
grant execute on function public.approve_synapse_team(text) to authenticated;
grant execute on function public.reject_synapse_team(text) to authenticated;

-- Backfill any registrations that were rejected before this migration.
insert into public.rejected_teams (team_code, rejected_by, rejected_at)
select team_code, null, coalesce(updated_at, submitted_at, now())
from public.registrations
where status = 'rejected'
on conflict (team_code) do nothing;
