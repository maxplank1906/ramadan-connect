create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  city text not null check (city in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other')),
  contact_email text not null check (char_length(contact_email) <= 254),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 32),
  description text not null default '' check (char_length(description) <= 2000),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id)
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  category text not null check (category in ('Sehri', 'Iftar', 'Food distribution', 'Ration', 'Eid support', 'Food rescue')),
  description text not null check (char_length(btrim(description)) between 20 and 5000),
  cover_image_url text check (cover_image_url is null or char_length(cover_image_url) <= 2000),
  location text not null check (char_length(btrim(location)) between 2 and 240),
  city text not null check (city in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other')),
  event_date date not null,
  start_time time not null,
  end_time time not null,
  meal_target integer not null default 0 check (meal_target >= 0 and meal_target <= 1000000),
  required_volunteers integer not null default 0 check (required_volunteers >= 0 and required_volunteers <= 100000),
  required_resources text not null default '' check (char_length(required_resources) <= 3000),
  contact_details text not null check (char_length(btrim(contact_details)) between 3 and 500),
  visibility text not null default 'private' check (visibility in ('private', 'public')),
  status text not null default 'Draft' check (status in ('Draft', 'Pending approval', 'Published', 'Active', 'Completed', 'Rejected', 'Cancelled')),
  confirmed_meals_distributed integer not null default 0 check (confirmed_meals_distributed >= 0),
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (confirmed_meals_distributed <= meal_target)
);

create table if not exists public.volunteer_registrations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  volunteer_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  message text not null default '' check (char_length(message) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, volunteer_id)
);

create table if not exists public.campaign_updates (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  message text not null check (char_length(btrim(message)) between 3 and 3000),
  image_url text check (image_url is null or char_length(image_url) <= 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  donor_id uuid references auth.users (id) on delete set null,
  amount_pkr numeric(12,2) check (amount_pkr is null or amount_pkr >= 0),
  resource_description text not null default '' check (char_length(resource_description) <= 1000),
  status text not null default 'received' check (status in ('pledged', 'received', 'cancelled')),
  created_at timestamptz not null default now()
);

create or replace function public.protect_campaign_authority_fields()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.current_user_has_role('admin') then
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id
    or new.organization_id is distinct from old.organization_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Campaign ownership and identity cannot be changed' using errcode = '42501';
  end if;

  if new.owner_id is distinct from auth.uid() then
    raise exception 'Campaign belongs to another organizer' using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if not (
      (old.status in ('Draft', 'Rejected') and new.status = 'Pending approval')
      or (old.status = 'Published' and new.status in ('Active', 'Cancelled'))
      or (old.status = 'Active' and new.status in ('Completed', 'Cancelled'))
    ) then
      raise exception 'Invalid organizer campaign status transition' using errcode = '42501';
    end if;
  end if;

  if new.visibility is distinct from old.visibility
    and new.visibility = 'public' then
    raise exception 'Public visibility requires administrator approval' using errcode = '42501';
  end if;

  return new;
end;
$$;
revoke all on function public.protect_campaign_authority_fields() from public, anon, authenticated;

drop trigger if exists protect_campaign_authority_fields on public.campaigns;
create trigger protect_campaign_authority_fields
  before update on public.campaigns for each row execute procedure public.protect_campaign_authority_fields();

create or replace function public.validate_campaign_insert()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.current_user_has_role('organizer') then
    raise exception 'Verified organizer permission required' using errcode = '42501';
  end if;
  if new.owner_id is distinct from auth.uid() then
    raise exception 'Campaign owner must be the authenticated organizer' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.organizations o
    where o.id = new.organization_id and o.owner_id = auth.uid()
  ) then
    raise exception 'Organization does not belong to the authenticated organizer' using errcode = '42501';
  end if;
  if new.status not in ('Draft', 'Pending approval') then
    raise exception 'New campaigns must begin as Draft or Pending approval' using errcode = '42501';
  end if;
  if new.visibility = 'public' then
    raise exception 'New campaigns cannot be publicly visible without moderation' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_campaign_insert() from public, anon, authenticated;

drop trigger if exists validate_campaign_insert on public.campaigns;
create trigger validate_campaign_insert
  before insert on public.campaigns for each row execute procedure public.validate_campaign_insert();

create or replace function public.validate_organization_insert()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.current_user_has_role('organizer') then
    raise exception 'Verified organizer permission required' using errcode = '42501';
  end if;
  if new.owner_id is distinct from auth.uid() then
    raise exception 'Organization owner must be the authenticated organizer' using errcode = '42501';
  end if;
  new.verified := false;
  return new;
end;
$$;
revoke all on function public.validate_organization_insert() from public, anon, authenticated;

drop trigger if exists validate_organization_insert on public.organizations;
create trigger validate_organization_insert
  before insert on public.organizations for each row execute procedure public.validate_organization_insert();

create index if not exists campaigns_owner_idx on public.campaigns (owner_id, status, event_date);
create index if not exists volunteer_campaign_idx on public.volunteer_registrations (campaign_id, status);
create index if not exists contributions_campaign_idx on public.contributions (campaign_id, created_at);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin new.updated_at := now(); return new; end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists organizations_updated_at on public.organizations;
create trigger organizations_updated_at before update on public.organizations for each row execute procedure public.set_updated_at();
drop trigger if exists campaigns_updated_at on public.campaigns;
create trigger campaigns_updated_at before update on public.campaigns for each row execute procedure public.set_updated_at();
drop trigger if exists registrations_updated_at on public.volunteer_registrations;
create trigger registrations_updated_at before update on public.volunteer_registrations for each row execute procedure public.set_updated_at();

create or replace function public.can_manage_campaign(target_campaign_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.campaigns c
    where c.id = target_campaign_id
      and c.owner_id = auth.uid()
  ) or public.current_user_has_role('admin');
$$;
revoke all on function public.can_manage_campaign(uuid) from public, anon;
grant execute on function public.can_manage_campaign(uuid) to authenticated;

create or replace function public.submit_campaign_for_review(target_campaign_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.current_user_has_role('organizer') then
    raise exception 'Verified organizer permission required' using errcode = '42501';
  end if;
  update public.campaigns
    set status = 'Pending approval', review_note = null
    where id = target_campaign_id and owner_id = auth.uid()
      and status in ('Draft', 'Rejected');
  if not found then raise exception 'Campaign cannot be submitted for review'; end if;
end;
$$;
revoke all on function public.submit_campaign_for_review(uuid) from public, anon;
grant execute on function public.submit_campaign_for_review(uuid) to authenticated;

create or replace function public.moderate_campaign(target_campaign_id uuid, decision text, note text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.current_user_has_role('admin') then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;
  if decision not in ('Published', 'Rejected') then raise exception 'Invalid moderation decision'; end if;
  update public.campaigns
    set status = decision,
        visibility = case when decision = 'Published' then 'public' else visibility end,
        review_note = nullif(left(btrim(coalesce(note, '')), 2000), '')
    where id = target_campaign_id and status = 'Pending approval';
  if not found then raise exception 'Campaign is not awaiting moderation'; end if;
end;
$$;
revoke all on function public.moderate_campaign(uuid, text, text) from public, anon;
grant execute on function public.moderate_campaign(uuid, text, text) to authenticated;

alter table public.organizations enable row level security;
alter table public.campaigns enable row level security;
alter table public.volunteer_registrations enable row level security;
alter table public.campaign_updates enable row level security;
alter table public.contributions enable row level security;

revoke all on public.organizations from anon, authenticated;
revoke all on public.campaigns from anon, authenticated;
revoke all on public.volunteer_registrations from anon, authenticated;
revoke all on public.campaign_updates from anon, authenticated;
revoke all on public.contributions from anon, authenticated;

grant select, insert, update on public.organizations to authenticated;
grant select, insert, update on public.campaigns to authenticated;
grant select, insert, update on public.volunteer_registrations to authenticated;
grant select, insert on public.campaign_updates to authenticated;
grant select on public.contributions to authenticated;

drop policy if exists organizations_owner_admin on public.organizations;
create policy organizations_owner_admin on public.organizations for all to authenticated
  using (owner_id = auth.uid() or public.current_user_has_role('admin'))
  with check (owner_id = auth.uid() or public.current_user_has_role('admin'));

drop policy if exists campaigns_own on public.campaigns;
create policy campaigns_own on public.campaigns for all to authenticated
  using (owner_id = auth.uid() or public.current_user_has_role('admin'))
  with check (owner_id = auth.uid() or public.current_user_has_role('admin'));

drop policy if exists campaigns_public_read on public.campaigns;
create policy campaigns_public_read on public.campaigns for select to anon, authenticated
  using (visibility = 'public' and status = 'Published');

drop policy if exists registrations_volunteer on public.volunteer_registrations;
create policy registrations_volunteer on public.volunteer_registrations for all to authenticated
  using (volunteer_id = auth.uid() or public.can_manage_campaign(campaign_id))
  with check (volunteer_id = auth.uid() or public.can_manage_campaign(campaign_id));

drop policy if exists updates_owner_read on public.campaign_updates;
create policy updates_owner_read on public.campaign_updates for all to authenticated
  using (public.can_manage_campaign(campaign_id))
  with check (public.can_manage_campaign(campaign_id));

drop policy if exists contributions_owner_read on public.contributions;
create policy contributions_owner_read on public.contributions for select to authenticated
  using (public.can_manage_campaign(campaign_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campaign-covers', 'campaign-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists campaign_covers_insert on storage.objects;
drop policy if exists "Campaign covers insert" on storage.objects;
create policy campaign_covers_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'campaign-covers'
    and auth.uid() is not null
  );

drop policy if exists campaign_covers_select on storage.objects;
create policy campaign_covers_select on storage.objects for select to anon, authenticated
  using (bucket_id = 'campaign-covers');

drop policy if exists campaign_covers_update on storage.objects;
create policy campaign_covers_update on storage.objects for update to authenticated
  using (
    bucket_id = 'campaign-covers'
    and name like (auth.uid()::text || '/%')
  )
  with check (
    bucket_id = 'campaign-covers'
    and name like (auth.uid()::text || '/%')
  );

drop policy if exists campaign_covers_delete on storage.objects;
create policy campaign_covers_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'campaign-covers'
    and name like (auth.uid()::text || '/%')
  );
