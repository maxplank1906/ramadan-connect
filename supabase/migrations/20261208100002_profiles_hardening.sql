-- Profiles privacy hardening for the real backend.
-- Authentication identity remains in auth.users; profiles contain application metadata only.

alter table public.profiles
  alter column full_name set default '',
  alter column preferred_city set default 'Other';

alter table public.profiles enable row level security;

revoke all on public.profiles from anon;
grant select on public.profiles to anon;

-- Public profile reads are intentionally denied. Existing full-profile policies
-- remain limited to the profile owner or an administrator.
drop policy if exists profiles_public_read on public.profiles;

revoke all on public.profiles from authenticated;
grant select, update on public.profiles to authenticated;

drop policy if exists profiles_read_owner on public.profiles;
create policy profiles_read_owner on public.profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists profiles_update_owner on public.profiles;
create policy profiles_update_owner on public.profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read on public.profiles for select to authenticated
  using (public.current_user_has_role('admin'));

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles for update to authenticated
  using (public.current_user_has_role('admin'))
  with check (public.current_user_has_role('admin'));
