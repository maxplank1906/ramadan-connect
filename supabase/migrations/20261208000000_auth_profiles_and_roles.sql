create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  phone text check (phone is null or char_length(phone) <= 32),
  preferred_city text not null default 'Other'
    check (preferred_city in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other')),
  requested_activities text[] not null default '{}'
    check (requested_activities <@ array['donor', 'volunteer', 'organizer', 'assistance_seeker']::text[]),
  organizer_status text not null default 'not_requested'
    check (organizer_status in ('not_requested', 'pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('organizer', 'admin')),
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  primary key (user_id, role)
);

create or replace function public.current_user_has_role(requested_role text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = requested_role
  );
$$;

revoke all on function public.current_user_has_role(text) from public, anon;
grant execute on function public.current_user_has_role(text) to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  activities_json jsonb := coalesce(new.raw_user_meta_data -> 'intended_activities', '[]'::jsonb);
  requested text[] := '{}'::text[];
  city text;
begin
  if jsonb_typeof(activities_json) = 'array' then
    select coalesce(array_agg(item.value), '{}'::text[])
      into requested
      from jsonb_array_elements_text(activities_json) as item(value)
      where item.value in ('donor', 'volunteer', 'organizer', 'assistance_seeker');
  end if;

  city := case
    when metadata ->> 'preferred_city' in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other')
      then metadata ->> 'preferred_city'
    else 'Other'
  end;

  insert into public.profiles (
    user_id,
    full_name,
    phone,
    preferred_city,
    requested_activities,
    organizer_status
  ) values (
    new.id,
    left(trim(coalesce(metadata ->> 'full_name', '')), 100),
    nullif(left(trim(coalesce(metadata ->> 'phone', '')), 32), ''),
    city,
    requested,
    case when 'organizer' = any(requested) then 'pending' else 'not_requested' end
  );

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

insert into public.profiles (
  user_id,
  full_name,
  phone,
  preferred_city,
  requested_activities,
  organizer_status
)
select
  auth_user.id,
  left(trim(coalesce(auth_user.raw_user_meta_data ->> 'full_name', '')), 100),
  nullif(left(trim(coalesce(auth_user.raw_user_meta_data ->> 'phone', '')), 32), ''),
  case
    when (coalesce(auth_user.raw_user_meta_data, '{}'::jsonb) ->> 'preferred_city')
      in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other')
      then auth_user.raw_user_meta_data ->> 'preferred_city'
    else 'Other'
  end,
  activity_data.activities,
  case when 'organizer' = any(activity_data.activities) then 'pending' else 'not_requested' end
from auth.users as auth_user
cross join lateral (
  select coalesce(array_agg(item.value), '{}'::text[]) as activities
  from jsonb_array_elements_text(
    case
      when jsonb_typeof(coalesce(auth_user.raw_user_meta_data, '{}'::jsonb) -> 'intended_activities') = 'array'
        then coalesce(auth_user.raw_user_meta_data -> 'intended_activities', '[]'::jsonb)
      else '[]'::jsonb
    end
  ) as item(value)
  where item.value in ('donor', 'volunteer', 'organizer', 'assistance_seeker')
) as activity_data
on conflict (user_id) do nothing;

create or replace function public.protect_profile_authority_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'Profile identity cannot be changed';
  end if;

  if new.organizer_status is distinct from old.organizer_status
    and not public.current_user_has_role('admin') then
    raise exception 'Organizer verification is managed by administrators';
  end if;

  if new.created_at is distinct from old.created_at
    and not public.current_user_has_role('admin') then
    raise exception 'Profile creation time cannot be changed';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.protect_profile_authority_fields() from public, anon, authenticated;

drop trigger if exists protect_profile_authority_fields on public.profiles;
create trigger protect_profile_authority_fields
  before update on public.profiles
  for each row execute procedure public.protect_profile_authority_fields();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.user_roles from anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;

drop policy if exists profiles_read_own_or_admin on public.profiles;
create policy profiles_read_own_or_admin
  on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.current_user_has_role('admin'));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin
  on public.profiles for update to authenticated
  using (public.current_user_has_role('admin'))
  with check (public.current_user_has_role('admin'));

drop policy if exists user_roles_read_own_or_admin on public.user_roles;
create policy user_roles_read_own_or_admin
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.current_user_has_role('admin'));

create or replace function public.approve_organizer(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.current_user_has_role('admin') then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;

  update public.profiles
    set organizer_status = 'verified'
    where user_id = target_user_id
      and organizer_status = 'pending';

  if not found then
    raise exception 'No pending organizer request exists for this account';
  end if;

  insert into public.user_roles (user_id, role, granted_by)
    values (target_user_id, 'organizer', auth.uid())
    on conflict (user_id, role) do nothing;
end;
$$;

revoke all on function public.approve_organizer(uuid) from public, anon;
grant execute on function public.approve_organizer(uuid) to authenticated;
