create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users (id) on delete restrict,
  action text not null check (char_length(btrim(action)) between 2 and 100),
  record_type text not null check (char_length(btrim(record_type)) between 2 and 100),
  record_id text not null check (char_length(btrim(record_id)) between 1 and 200),
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.reported_content (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users (id) on delete set null,
  record_type text not null check (record_type in ('campaign', 'organization', 'user', 'update')),
  record_id text not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 1000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution text,
  reviewed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'information_requested')),
  submitted_reason text,
  admin_note text,
  reviewed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table if not exists public.organizer_application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.organizer_applications (id) on delete cascade,
  document_name text not null check (char_length(btrim(document_name)) between 1 and 200),
  storage_path text not null check (char_length(storage_path) <= 2000),
  uploaded_at timestamptz not null default now()
);

alter table public.profiles add column if not exists suspended boolean not null default false;
alter table public.profiles add column if not exists suspension_reason text;
alter table public.profiles add column if not exists suspended_at timestamptz;

create index if not exists audit_log_created_idx on public.admin_audit_log (created_at desc);
create index if not exists reports_status_idx on public.reported_content (status, created_at desc);
create index if not exists organizer_application_status_idx on public.organizer_applications (status, created_at);

create or replace function public.require_admin()
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.current_user_has_role('admin') then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.require_admin() from public, anon, authenticated;
grant execute on function public.require_admin() to authenticated;

create or replace function public.write_admin_audit(
  action text,
  record_type text,
  record_id text,
  reason text default null,
  metadata jsonb default '{}'::jsonb
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare audit_id uuid;
begin
  perform public.require_admin();
  insert into public.admin_audit_log (admin_user_id, action, record_type, record_id, reason, metadata)
  values (auth.uid(), action, record_type, record_id, reason, coalesce(metadata, '{}'::jsonb))
  returning id into audit_id;
  return audit_id;
end;
$$;
revoke all on function public.write_admin_audit(text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.write_admin_audit(text,text,text,text,jsonb) to authenticated;

create or replace function public.reject_organizer_application(target_user_id uuid, reason text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  if char_length(btrim(coalesce(reason, ''))) < 3 then raise exception 'A rejection reason is required'; end if;
  update public.profiles set organizer_status = 'rejected' where user_id = target_user_id and organizer_status = 'pending';
  if not found then raise exception 'No pending organizer application exists'; end if;
  update public.organizer_applications set status = 'rejected', admin_note = btrim(reason), reviewed_by = auth.uid(), updated_at = now() where user_id = target_user_id;
  perform public.write_admin_audit('reject_organizer', 'profile', target_user_id::text, btrim(reason));
end;
$$;
revoke all on function public.reject_organizer_application(uuid,text) from public, anon, authenticated;
grant execute on function public.reject_organizer_application(uuid,text) to authenticated;

create or replace function public.request_organizer_information(target_user_id uuid, request_note text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  if char_length(btrim(coalesce(request_note, ''))) < 3 then raise exception 'A request description is required'; end if;
  update public.organizer_applications set status = 'information_requested', admin_note = btrim(request_note), reviewed_by = auth.uid(), updated_at = now() where user_id = target_user_id and status = 'pending';
  if not found then raise exception 'No pending organizer application exists'; end if;
  perform public.write_admin_audit('request_organizer_information', 'profile', target_user_id::text, btrim(request_note));
end;
$$;
revoke all on function public.request_organizer_information(uuid,text) from public, anon, authenticated;
grant execute on function public.request_organizer_information(uuid,text) to authenticated;

create or replace function public.suspend_user_account(target_user_id uuid, reason text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  if target_user_id = auth.uid() then raise exception 'Administrators cannot suspend their own account'; end if;
  if char_length(btrim(coalesce(reason, ''))) < 3 then raise exception 'A suspension reason is required'; end if;
  update public.profiles set suspended = true, suspension_reason = btrim(reason), suspended_at = now() where user_id = target_user_id;
  if not found then raise exception 'User profile was not found'; end if;
  update auth.users set banned_until = 'infinity'::timestamptz where id = target_user_id;
  perform public.write_admin_audit('suspend_account', 'profile', target_user_id::text, btrim(reason));
end;
$$;
revoke all on function public.suspend_user_account(uuid,text) from public, anon, authenticated;
grant execute on function public.suspend_user_account(uuid,text) to authenticated;

create or replace function public.restore_user_account(target_user_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  update public.profiles set suspended = false, suspension_reason = null, suspended_at = null where user_id = target_user_id;
  if not found then raise exception 'User profile was not found'; end if;
  update auth.users set banned_until = null where id = target_user_id;
  perform public.write_admin_audit('restore_account', 'profile', target_user_id::text);
end;
$$;
revoke all on function public.restore_user_account(uuid) from public, anon, authenticated;
grant execute on function public.restore_user_account(uuid) to authenticated;

create or replace function public.suspend_campaign(target_campaign_id uuid, reason text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  if char_length(btrim(coalesce(reason, ''))) < 3 then raise exception 'A suspension reason is required'; end if;
  update public.campaigns set status = 'Cancelled', visibility = 'private', review_note = btrim(reason) where id = target_campaign_id;
  if not found then raise exception 'Campaign was not found'; end if;
  perform public.write_admin_audit('suspend_campaign', 'campaign', target_campaign_id::text, btrim(reason));
end;
$$;
revoke all on function public.suspend_campaign(uuid,text) from public, anon, authenticated;
grant execute on function public.suspend_campaign(uuid,text) to authenticated;

create or replace function public.resolve_content_report(target_report_id uuid, resolution text, status text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  if status not in ('resolved', 'dismissed') then raise exception 'Invalid report resolution'; end if;
  if char_length(btrim(coalesce(resolution, ''))) < 3 then raise exception 'A resolution summary is required'; end if;
  update public.reported_content set status = status, resolution = btrim(resolution), reviewed_by = auth.uid(), updated_at = now() where id = target_report_id and status in ('open', 'reviewing');
  if not found then raise exception 'Report is not open'; end if;
  perform public.write_admin_audit('resolve_report', 'reported_content', target_report_id::text, btrim(resolution), jsonb_build_object('resolution_status', status));
end;
$$;
revoke all on function public.resolve_content_report(uuid,text,text) from public, anon, authenticated;
grant execute on function public.resolve_content_report(uuid,text,text) to authenticated;

alter table public.admin_audit_log enable row level security;
alter table public.reported_content enable row level security;
alter table public.organizer_applications enable row level security;
alter table public.organizer_application_documents enable row level security;

revoke all on public.admin_audit_log from anon, authenticated;
revoke all on public.reported_content from anon, authenticated;
revoke all on public.organizer_applications from anon, authenticated;
revoke all on public.organizer_application_documents from anon, authenticated;

grant select on public.admin_audit_log to authenticated;
grant select, insert, update on public.reported_content to authenticated;
grant select on public.organizer_applications to authenticated;
grant select on public.organizer_application_documents to authenticated;

drop policy if exists audit_admin_read on public.admin_audit_log;
create policy audit_admin_read on public.admin_audit_log for select to authenticated using (public.current_user_has_role('admin'));

drop policy if exists reports_admin_read on public.reported_content;
create policy reports_admin_read on public.reported_content for select to authenticated using (public.current_user_has_role('admin'));
drop policy if exists reports_authenticated_insert on public.reported_content;
create policy reports_authenticated_insert on public.reported_content for insert to authenticated with check (reporter_id = auth.uid());
drop policy if exists reports_admin_update on public.reported_content;
create policy reports_admin_update on public.reported_content for update to authenticated using (public.current_user_has_role('admin')) with check (public.current_user_has_role('admin'));

drop policy if exists organizer_applications_admin on public.organizer_applications;
create policy organizer_applications_admin on public.organizer_applications for select to authenticated using (public.current_user_has_role('admin') or user_id = auth.uid());
drop policy if exists organizer_documents_admin on public.organizer_application_documents;
create policy organizer_documents_admin on public.organizer_application_documents for select to authenticated using (exists (select 1 from public.organizer_applications a where a.id = application_id and (a.user_id = auth.uid() or public.current_user_has_role('admin'))));

insert into storage.buckets (id, name, public) values ('organizer-documents', 'organizer-documents', false)
on conflict (id) do update set public = false;

drop policy if exists organizer_documents_upload on storage.objects;
create policy organizer_documents_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'organizer-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists organizer_documents_read on storage.objects;
create policy organizer_documents_read on storage.objects for select to authenticated
  using (bucket_id = 'organizer-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.current_user_has_role('admin')));

insert into public.organizer_applications (user_id, organization_id, status)
select p.user_id,
       o.id,
       case p.organizer_status
         when 'rejected' then 'rejected'
         else 'pending'
       end
from public.profiles p
left join public.organizations o on o.owner_id = p.user_id
where p.organizer_status in ('pending', 'rejected')
on conflict (user_id) do update set
  organization_id = excluded.organization_id,
  status = case when public.organizer_applications.status = 'approved' then 'approved' else excluded.status end,
  updated_at = now();

create or replace function public.approve_organizer(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.require_admin();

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

  update public.organizer_applications
    set status = 'approved', reviewed_by = auth.uid(), updated_at = now()
    where user_id = target_user_id;

  perform public.write_admin_audit('approve_organizer', 'profile', target_user_id::text);
end;
$$;
revoke all on function public.approve_organizer(uuid) from public, anon;
grant execute on function public.approve_organizer(uuid) to authenticated;

create or replace function public.moderate_campaign(target_campaign_id uuid, decision text, note text default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.require_admin();
  if decision not in ('Published', 'Rejected') then raise exception 'Invalid moderation decision'; end if;

  update public.campaigns
    set status = decision,
        visibility = case when decision = 'Published' then 'public' else visibility end,
        review_note = nullif(left(btrim(coalesce(note, '')), 2000), '')
    where id = target_campaign_id and status = 'Pending approval';

  if not found then raise exception 'Campaign is not awaiting moderation'; end if;
  perform public.write_admin_audit(
    case when decision = 'Published' then 'approve_campaign' else 'reject_campaign' end,
    'campaign',
    target_campaign_id::text,
    nullif(left(btrim(coalesce(note, '')), 2000), '')
  );
end;
$$;
revoke all on function public.moderate_campaign(uuid,text,text) from public, anon;
grant execute on function public.moderate_campaign(uuid,text,text) to authenticated;
