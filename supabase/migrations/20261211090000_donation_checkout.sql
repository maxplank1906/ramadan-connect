-- Ramadan Connect: pledge checkout, campaign funding totals and volunteer availability.
-- Apply after 20261208100003_public_read_grants_and_privacy_fix.sql.
-- No real money moves: checkout confirmations are simulated in the browser and
-- recorded through a validated security-definer function.

-- 1. Campaign presentation fields ------------------------------------------------
alter table public.campaigns
  add column if not exists funding_target_pkr integer not null default 0
    check (funding_target_pkr >= 0 and funding_target_pkr <= 100000000),
  add column if not exists latitude numeric(8,5)
    check (latitude is null or latitude between -90 and 90),
  add column if not exists longitude numeric(8,5)
    check (longitude is null or longitude between -180 and 180),
  add column if not exists is_sample boolean not null default false;

-- 2. Donation checkout fields ------------------------------------------------------
create or replace function public.generate_receipt_reference()
returns text language sql volatile set search_path = public, pg_temp as $$
  select 'RC-' || to_char(now() at time zone 'Asia/Karachi', 'YYMMDD') || '-'
    || upper(substr(md5(gen_random_uuid()::text), 1, 6));
$$;

alter table public.donations
  add column if not exists payment_method text
    check (payment_method is null or payment_method in ('jazzcash', 'easypaisa', 'card', 'bank_transfer')),
  add column if not exists is_anonymous boolean not null default false,
  add column if not exists donor_message text
    check (donor_message is null or char_length(donor_message) <= 280),
  add column if not exists donor_display_name text
    check (donor_display_name is null or char_length(donor_display_name) <= 60),
  add column if not exists payment_last4 text
    check (payment_last4 is null or payment_last4 ~ '^[0-9]{4}$'),
  add column if not exists reference_code text not null default public.generate_receipt_reference();

create unique index if not exists donations_reference_code_key on public.donations(reference_code);

alter table public.in_kind_contributions
  add column if not exists reference_code text not null default public.generate_receipt_reference();

create unique index if not exists in_kind_reference_code_key on public.in_kind_contributions(reference_code);

-- 3. Donations can only be created through the validated checkout function --------
revoke insert, update on public.donations from authenticated;
grant update (status, coordination_note) on public.donations to authenticated;

drop policy if exists donations_owner_insert on public.donations;
drop policy if exists donations_owner_update on public.donations;
drop policy if exists donations_manager_update on public.donations;
create policy donations_manager_update on public.donations for update to authenticated
  using (public.can_manage_real_campaign(campaign_id))
  with check (public.can_manage_real_campaign(campaign_id));

create or replace function public.create_campaign_donation(
  target_campaign_id uuid,
  amount numeric,
  method text,
  anonymous boolean default false,
  message text default null,
  last4 text default null
) returns table (
  id uuid,
  reference_code text,
  amount_pkr numeric,
  payment_method text,
  is_anonymous boolean,
  donor_message text,
  created_at timestamptz
) language plpgsql security definer set search_path = public, pg_temp as $$
declare
  donor uuid := auth.uid();
  campaign_org uuid;
  display_name text;
  clean_message text := nullif(left(btrim(coalesce(message, '')), 280), '');
begin
  if donor is null then
    raise exception 'Sign in to complete your donation' using errcode = '42501';
  end if;

  select c.organization_id into campaign_org
  from public.campaigns c
  where c.id = target_campaign_id and c.status = 'Published' and c.visibility = 'public';
  if not found then
    raise exception 'This campaign is not accepting donations' using errcode = 'P0001';
  end if;

  if amount is null or amount < 100 or amount > 5000000 then
    raise exception 'Donation amount must be between PKR 100 and PKR 5,000,000' using errcode = '22023';
  end if;
  if method not in ('jazzcash', 'easypaisa', 'card', 'bank_transfer') then
    raise exception 'Choose a supported payment method' using errcode = '22023';
  end if;
  if last4 is not null and last4 !~ '^[0-9]{4}$' then
    raise exception 'Invalid payment reference digits' using errcode = '22023';
  end if;

  if not coalesce(anonymous, false) then
    select nullif(
      btrim(split_part(btrim(p.full_name), ' ', 1) ||
        case when split_part(btrim(p.full_name), ' ', 2) <> ''
          then ' ' || left(split_part(btrim(p.full_name), ' ', 2), 1) || '.'
          else '' end),
      '')
      into display_name
    from public.profiles p where p.user_id = donor;
  end if;

  return query
  insert into public.donations as d (
    donor_user_id, campaign_id, organization_id, amount_pkr, status,
    payment_method, is_anonymous, donor_message, donor_display_name, payment_last4
  ) values (
    donor, target_campaign_id, campaign_org, round(amount, 0), 'received',
    method, coalesce(anonymous, false), clean_message,
    case when coalesce(anonymous, false) then null else left(coalesce(display_name, 'A supporter'), 60) end,
    last4
  )
  returning d.id, d.reference_code, d.amount_pkr, d.payment_method, d.is_anonymous, d.donor_message, d.created_at;
end;
$$;
revoke all on function public.create_campaign_donation(uuid, numeric, text, boolean, text, text) from public, anon, authenticated;
grant execute on function public.create_campaign_donation(uuid, numeric, text, boolean, text, text) to authenticated;

-- 4. Public aggregates. Views run with owner rights so donors stay private while
--    totals and opt-in supporter names are public for published campaigns only.
create or replace view public.campaign_funding_totals
with (security_barrier = true) as
  select c.id as campaign_id,
         coalesce(sum(d.amount_pkr) filter (where d.status = 'received'), 0)::numeric(14,2) as raised_pkr,
         count(d.id) filter (where d.status = 'received') as donation_count,
         count(distinct d.donor_user_id) filter (where d.status = 'received') as supporter_count
  from public.campaigns c
  left join public.donations d on d.campaign_id = c.id
  where c.status = 'Published' and c.visibility = 'public'
  group by c.id;
grant select on public.campaign_funding_totals to anon, authenticated;

create or replace view public.campaign_recent_supporters
with (security_barrier = true) as
  select d.id, d.campaign_id,
         case when d.is_anonymous then null else d.donor_display_name end as display_name,
         d.is_anonymous, d.amount_pkr, d.donor_message, d.created_at
  from public.donations d
  join public.campaigns c on c.id = d.campaign_id
  where d.status = 'received' and c.status = 'Published' and c.visibility = 'public';
grant select on public.campaign_recent_supporters to anon, authenticated;

create or replace view public.volunteer_opportunity_availability
with (security_barrier = true) as
  select o.id as opportunity_id, o.campaign_id, o.slots,
         count(a.id) filter (where a.status in ('submitted', 'confirmed')) as filled,
         greatest(o.slots - count(a.id) filter (where a.status in ('submitted', 'confirmed')), 0) as remaining
  from public.volunteer_opportunities o
  join public.campaigns c on c.id = o.campaign_id
  left join public.volunteer_applications a on a.opportunity_id = o.id
  where c.status = 'Published' and c.visibility = 'public'
  group by o.id;
grant select on public.volunteer_opportunity_availability to anon, authenticated;

-- 5. Volunteer applications: only for open shifts with places left on published campaigns.
create or replace function public.validate_volunteer_application()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare remaining_places integer;
begin
  if public.is_platform_admin() then return new; end if;
  select greatest(o.slots - count(a.id) filter (where a.status in ('submitted', 'confirmed')), 0)
    into remaining_places
  from public.volunteer_opportunities o
  join public.campaigns c on c.id = o.campaign_id
  left join public.volunteer_applications a on a.opportunity_id = o.id
  where o.id = new.opportunity_id and o.status = 'open'
    and c.status = 'Published' and c.visibility = 'public'
  group by o.id, o.slots;
  if remaining_places is null then
    raise exception 'This volunteer shift is not accepting applications' using errcode = 'P0001';
  end if;
  if remaining_places <= 0 then
    raise exception 'This volunteer shift is full' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_volunteer_application() from public, anon, authenticated;

drop trigger if exists validate_volunteer_application on public.volunteer_applications;
create trigger validate_volunteer_application
  before insert on public.volunteer_applications
  for each row execute function public.validate_volunteer_application();
