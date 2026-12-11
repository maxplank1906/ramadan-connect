-- Allow pending organizer applicants to submit organization details for review.
-- The role itself remains administrator-managed.

alter table public.organizer_applications
  add column if not exists organization_name text
    check (organization_name is null or char_length(btrim(organization_name)) between 2 and 120),
  add column if not exists city text
    check (city is null or city in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other')),
  add column if not exists contact_email text
    check (contact_email is null or char_length(contact_email) <= 254),
  add column if not exists contact_phone text
    check (contact_phone is null or char_length(contact_phone) <= 32),
  add column if not exists description text
    check (description is null or char_length(description) <= 2000);

grant insert, update (organization_name, city, contact_email, contact_phone, description, submitted_reason)
  on public.organizer_applications to authenticated;
revoke update (status) on public.organizer_applications from authenticated;

drop policy if exists organizer_applications_submit_own on public.organizer_applications;
create policy organizer_applications_submit_own on public.organizer_applications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.profiles p
      where p.user_id = auth.uid() and p.organizer_status = 'pending'
    )
  );

drop policy if exists organizer_applications_update_own_pending on public.organizer_applications;
create policy organizer_applications_update_own_pending on public.organizer_applications
  for update to authenticated
  using (
    user_id = auth.uid()
    and status in ('pending', 'information_requested')
    and exists (
      select 1 from public.profiles p
      where p.user_id = auth.uid() and p.organizer_status = 'pending'
    )
  )
  with check (
    user_id = auth.uid()
    and status in ('pending', 'information_requested')
    and exists (
      select 1 from public.profiles p
      where p.user_id = auth.uid() and p.organizer_status = 'pending'
    )
  );
