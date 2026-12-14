-- Ramadan Connect QA hardening + food rescue map support.
-- Apply after 20261212110000_organizer_application_wizard.sql.
-- Idempotent: safe to re-run. Does not delete or rewrite existing rows.
--
-- 1. Campaign moderation bypass: organizers can no longer change public content
--    of a campaign once it has left Draft/Rejected (approval is required again).
-- 2. Volunteer applications: applicants can no longer self-confirm; only the
--    campaign manager can confirm/decline. Applicants may only withdraw.
-- 3. Volunteer capacity: the shift row is locked while capacity is checked so
--    concurrent applications cannot overfill a shift.
-- 4. In-kind offers: contributors can no longer change coordination status.
-- 5. Food rescue: public pickup coordinates, expiry-aware public reads, column-
--    limited anonymous access, and claim/decision RPCs (no direct claim writes).
-- 6. Reports: resolve_content_report failed for every call ("column reference
--    status is ambiguous"), and reporters could file reports as already dismissed.

-- 1. Campaign content lock ------------------------------------------------------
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

  if new.is_sample is distinct from old.is_sample then
    raise exception 'Sample flags are managed by administrators' using errcode = '42501';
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

  -- Content reviewed by an administrator is frozen once submitted.
  if old.status not in ('Draft', 'Rejected') and (
    new.title is distinct from old.title
    or new.category is distinct from old.category
    or new.description is distinct from old.description
    or new.cover_image_url is distinct from old.cover_image_url
    or new.location is distinct from old.location
    or new.city is distinct from old.city
    or new.event_date is distinct from old.event_date
    or new.start_time is distinct from old.start_time
    or new.end_time is distinct from old.end_time
    or new.meal_target is distinct from old.meal_target
    or new.required_volunteers is distinct from old.required_volunteers
    or new.required_resources is distinct from old.required_resources
    or new.contact_details is distinct from old.contact_details
    or new.visibility is distinct from old.visibility
    or new.funding_target_pkr is distinct from old.funding_target_pkr
    or new.latitude is distinct from old.latitude
    or new.longitude is distinct from old.longitude
  ) then
    raise exception 'Campaign details are locked after submission for review' using errcode = '42501';
  end if;

  return new;
end;
$$;
revoke all on function public.protect_campaign_authority_fields() from public, anon, authenticated;

-- 2. Volunteer application transitions -----------------------------------------
create or replace function public.guard_volunteer_application_update()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare manages boolean;
begin
  if public.is_platform_admin() then return new; end if;

  if new.opportunity_id is distinct from old.opportunity_id
    or new.applicant_user_id is distinct from old.applicant_user_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Application identity cannot be changed' using errcode = '42501';
  end if;

  select public.can_manage_real_campaign(o.campaign_id) into manages
  from public.volunteer_opportunities o where o.id = new.opportunity_id;

  if new.status is distinct from old.status then
    if coalesce(manages, false) and (
      (old.status = 'submitted' and new.status in ('confirmed', 'rejected'))
      or (old.status = 'confirmed' and new.status = 'rejected')
    ) then
      return new;
    end if;
    if old.applicant_user_id = auth.uid()
      and old.status in ('submitted', 'confirmed') and new.status = 'withdrawn' then
      return new;
    end if;
    raise exception 'This volunteer application status change is not allowed' using errcode = '42501';
  end if;

  if new.application_note is distinct from old.application_note
    and not (old.applicant_user_id = auth.uid() and old.status = 'submitted') then
    raise exception 'The application note can only be edited by the applicant before review' using errcode = '42501';
  end if;

  return new;
end;
$$;
revoke all on function public.guard_volunteer_application_update() from public, anon, authenticated;

drop trigger if exists guard_volunteer_application_update on public.volunteer_applications;
create trigger guard_volunteer_application_update
  before update on public.volunteer_applications
  for each row execute function public.guard_volunteer_application_update();

-- New applications always start as submitted.
create or replace function public.validate_volunteer_application()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare remaining_places integer;
begin
  if public.is_platform_admin() then return new; end if;
  if new.applicant_user_id is distinct from auth.uid() then
    raise exception 'Applications must be submitted by the signed-in volunteer' using errcode = '42501';
  end if;
  new.status := 'submitted';

  -- 3. Serialise capacity checks per shift.
  perform 1 from public.volunteer_opportunities where id = new.opportunity_id for update;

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

-- 4. In-kind coordination status belongs to the campaign manager ----------------
create or replace function public.guard_in_kind_update()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.is_platform_admin() then return new; end if;
  if new.contributor_user_id is distinct from old.contributor_user_id
    or new.campaign_id is distinct from old.campaign_id
    or new.organization_id is distinct from old.organization_id then
    raise exception 'Contribution identity cannot be changed' using errcode = '42501';
  end if;
  if new.status is distinct from old.status
    and not public.can_manage_real_campaign(old.campaign_id)
    and not (old.contributor_user_id = auth.uid() and new.status = 'cancelled' and old.status = 'submitted') then
    raise exception 'Only the campaign organizer can change coordination status' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_in_kind_update() from public, anon, authenticated;

drop trigger if exists guard_in_kind_update on public.in_kind_contributions;
create trigger guard_in_kind_update
  before update on public.in_kind_contributions
  for each row execute function public.guard_in_kind_update();

-- 5. Food rescue ------------------------------------------------------------------
alter table public.food_rescue_listings
  add column if not exists latitude numeric(8,5)
    check (latitude is null or latitude between -90 and 90),
  add column if not exists longitude numeric(8,5)
    check (longitude is null or longitude between -180 and 180),
  add column if not exists food_type text
    check (food_type is null or food_type in ('cooked_meals', 'bakery', 'raw_produce', 'packaged', 'other')),
  add column if not exists city text
    check (city is null or city in ('Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Other'));

create or replace function public.validate_food_rescue_listing()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare via_rpc boolean := coalesce(current_setting('app.food_rescue_rpc', true), '') = 'on';
begin
  if public.is_platform_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if auth.uid() is null or not public.current_user_has_role('organizer') then
      raise exception 'Only verified organizers can publish food rescue listings' using errcode = '42501';
    end if;
    if new.publisher_user_id is distinct from auth.uid() then
      raise exception 'Listings must be published by the signed-in organizer' using errcode = '42501';
    end if;
    if new.organization_id is not null and not exists (
      select 1 from public.organizations o where o.id = new.organization_id and o.owner_id = auth.uid()
    ) then
      raise exception 'Organization does not belong to the signed-in organizer' using errcode = '42501';
    end if;
    new.status := 'open';
  else
    if new.publisher_user_id is distinct from old.publisher_user_id
      or new.organization_id is distinct from old.organization_id then
      raise exception 'Listing ownership cannot be changed' using errcode = '42501';
    end if;
    if new.status is distinct from old.status then
      -- open <-> claimed is driven only by the claim decision functions.
      if via_rpc then return new; end if;
      if new.status not in ('cancelled', 'expired') then
        raise exception 'Listings can only be cancelled directly' using errcode = '42501';
      end if;
      return new;
    end if;
  end if;
  if new.status = 'open' then
    if new.available_until is null or new.available_until <= now() then
      raise exception 'Open listings need a pickup deadline in the future' using errcode = '22023';
    end if;
    if new.available_until > now() + interval '72 hours' then
      raise exception 'Surplus food listings can stay open for at most 72 hours' using errcode = '22023';
    end if;
    if new.latitude is null or new.longitude is null then
      raise exception 'Choose the public pickup point on the map' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.validate_food_rescue_listing() from public, anon, authenticated;

drop trigger if exists validate_food_rescue_listing on public.food_rescue_listings;
create trigger validate_food_rescue_listing
  before insert or update on public.food_rescue_listings
  for each row execute function public.validate_food_rescue_listing();

-- Public sees only open, unexpired listings and never the publisher's user id.
drop policy if exists rescue_listings_public on public.food_rescue_listings;
create policy rescue_listings_public on public.food_rescue_listings for select to anon, authenticated
  using (status = 'open' and available_until > now());

revoke select on public.food_rescue_listings from anon;
grant select (id, organization_id, title, description, quantity, public_area, available_from,
  available_until, status, created_at, updated_at, latitude, longitude, food_type, city)
  on public.food_rescue_listings to anon;

-- Claims are created and decided only through these functions.
revoke insert, update on public.food_rescue_claims from authenticated;

create or replace function public.claim_food_rescue_listing(target_listing_id uuid, contact text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare listing public.food_rescue_listings%rowtype; claim_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to arrange a pickup' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(contact, ''))) not between 3 and 500 then
    raise exception 'Add a phone number or email the publisher can use to coordinate pickup' using errcode = '22023';
  end if;
  select * into listing from public.food_rescue_listings where id = target_listing_id for update;
  if not found or listing.status <> 'open' or listing.available_until <= now() then
    raise exception 'This listing is no longer available' using errcode = 'P0001';
  end if;
  if listing.publisher_user_id = auth.uid() then
    raise exception 'You cannot claim your own listing' using errcode = '42501';
  end if;
  insert into public.food_rescue_claims (listing_id, claimant_user_id, private_contact, status)
    values (target_listing_id, auth.uid(), btrim(contact), 'submitted')
    returning id into claim_id;
  return claim_id;
exception when unique_violation then
  raise exception 'You have already requested this pickup' using errcode = '23505';
end;
$$;
revoke all on function public.claim_food_rescue_listing(uuid, text) from public, anon;
grant execute on function public.claim_food_rescue_listing(uuid, text) to authenticated;

create or replace function public.decide_food_rescue_claim(target_claim_id uuid, decision text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare claim public.food_rescue_claims%rowtype; listing public.food_rescue_listings%rowtype;
begin
  perform set_config('app.food_rescue_rpc', 'on', true);
  select * into claim from public.food_rescue_claims where id = target_claim_id for update;
  if not found then raise exception 'Pickup request not found' using errcode = 'P0002'; end if;
  select * into listing from public.food_rescue_listings where id = claim.listing_id for update;

  if decision = 'withdrawn' then
    if claim.claimant_user_id <> auth.uid() or claim.status not in ('submitted', 'accepted') then
      raise exception 'This pickup request cannot be withdrawn' using errcode = '42501';
    end if;
    update public.food_rescue_claims set status = 'withdrawn' where id = claim.id;
    if claim.status = 'accepted' and listing.status = 'claimed' then
      update public.food_rescue_listings set status = case when available_until > now() then 'open' else 'expired' end
        where id = listing.id;
    end if;
    return;
  end if;

  if not (listing.publisher_user_id = auth.uid()
    or (listing.organization_id is not null and public.is_active_org_member(listing.organization_id))
    or public.is_platform_admin()) then
    raise exception 'Only the listing publisher can decide pickup requests' using errcode = '42501';
  end if;

  if decision = 'accepted' then
    if claim.status <> 'submitted' or listing.status <> 'open' then
      raise exception 'This pickup request can no longer be accepted' using errcode = 'P0001';
    end if;
    update public.food_rescue_claims set status = 'accepted' where id = claim.id;
    update public.food_rescue_claims set status = 'rejected'
      where listing_id = listing.id and id <> claim.id and status = 'submitted';
    update public.food_rescue_listings set status = 'claimed' where id = listing.id;
  elsif decision = 'rejected' then
    if claim.status <> 'submitted' then
      raise exception 'Only pending pickup requests can be declined' using errcode = 'P0001';
    end if;
    update public.food_rescue_claims set status = 'rejected' where id = claim.id;
  elsif decision = 'completed' then
    if claim.status <> 'accepted' then
      raise exception 'Only accepted pickups can be marked collected' using errcode = 'P0001';
    end if;
    update public.food_rescue_claims set status = 'completed' where id = claim.id;
  else
    raise exception 'Invalid decision' using errcode = '22023';
  end if;
end;
$$;
revoke all on function public.decide_food_rescue_claim(uuid, text) from public, anon;
grant execute on function public.decide_food_rescue_claim(uuid, text) to authenticated;

create index if not exists rescue_listings_open_geo_idx
  on public.food_rescue_listings (status, available_until) where status = 'open';

-- 6. Reports ------------------------------------------------------------------------
create or replace function public.resolve_content_report(target_report_id uuid, resolution text, status text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public.require_admin();
  if resolve_content_report.status not in ('resolved', 'dismissed') then raise exception 'Invalid report resolution'; end if;
  if char_length(btrim(coalesce(resolve_content_report.resolution, ''))) < 3 then raise exception 'A resolution summary is required'; end if;
  update public.reported_content as rc
    set status = resolve_content_report.status,
        resolution = btrim(resolve_content_report.resolution),
        reviewed_by = auth.uid(),
        updated_at = now()
    where rc.id = target_report_id and rc.status in ('open', 'reviewing');
  if not found then raise exception 'Report is not open'; end if;
  perform public.write_admin_audit('resolve_report', 'reported_content', target_report_id::text,
    btrim(resolve_content_report.resolution), jsonb_build_object('resolution_status', resolve_content_report.status));
end;
$$;
revoke all on function public.resolve_content_report(uuid, text, text) from public, anon, authenticated;
grant execute on function public.resolve_content_report(uuid, text, text) to authenticated;

create or replace function public.normalize_new_report()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.is_platform_admin() then return new; end if;
  new.reporter_id := auth.uid();
  new.status := 'open';
  new.resolution := null;
  new.reviewed_by := null;
  return new;
end;
$$;
revoke all on function public.normalize_new_report() from public, anon, authenticated;

drop trigger if exists normalize_new_report on public.reported_content;
create trigger normalize_new_report
  before insert on public.reported_content
  for each row execute function public.normalize_new_report();
