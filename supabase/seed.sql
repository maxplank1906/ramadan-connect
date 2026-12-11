-- DEMO DATA ONLY.
-- This file contains no real names, emails, phone numbers, addresses, or beneficiary data.
-- It attaches labeled demo records to the first existing authenticated account only.
-- Do not run this in a production project or against real pilot records.

begin;

do $$
declare
  demo_owner uuid;
  demo_org_id uuid := '10000000-0000-4000-8000-000000000001';
  demo_campaign_id uuid := '20000000-0000-4000-8000-000000000001';
  demo_opportunity_id uuid := '30000000-0000-4000-8000-000000000001';
  demo_rescue_id uuid := '40000000-0000-4000-8000-000000000001';
begin
  select id into demo_owner
  from auth.users
  order by created_at
  limit 1;

  if demo_owner is null then
    raise notice 'SEED SKIPPED: create a demo or development account, then rerun seed.sql.';
    return;
  end;

  alter table public.organizations disable trigger validate_organization_insert;
  alter table public.campaigns disable trigger validate_campaign_insert;

  insert into public.organizations (
    id, owner_id, name, city, contact_email, contact_phone, description, verified
  ) values (
    demo_org_id,
    demo_owner,
    'Demo Community Kitchen',
    'Islamabad',
    'demo@example.invalid',
    null,
    'Clearly labeled demo organization used only in development or staging.',
    true
  ) on conflict (owner_id) do update set
    name = excluded.name,
    city = excluded.city,
    contact_email = excluded.contact_email,
    description = excluded.description,
    verified = true,
    updated_at = now();

  select id into demo_org_id
  from public.organizations
  where owner_id = demo_owner;

  insert into public.organization_members (
    organization_id, user_id, member_role, status
  ) values (
    demo_org_id, demo_owner, 'owner', 'active'
  ) on conflict (organization_id, user_id) do update set
    member_role = 'owner', status = 'active', updated_at = now();

  insert into public.campaigns (
    id, organization_id, owner_id, title, category, description,
    location, city, event_date, start_time, end_time,
    meal_target, required_volunteers, required_resources,
    contact_details, visibility, status
  ) values (
    demo_campaign_id,
    demo_org_id,
    demo_owner,
    'Demo Iftar Distribution',
    'Iftar',
    'A clearly labeled demo campaign for local development and interface testing only.',
    'Demo public area',
    'Islamabad',
    (current_date + 7),
    '17:00',
    '20:00',
    100,
    10,
    'Demo volunteers and labeled test supplies',
    'demo@example.invalid',
    'public',
    'Published'
  ) on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    status = 'Published',
    visibility = 'public',
    updated_at = now();

  insert into public.volunteer_opportunities (
    id, campaign_id, organization_id, title, description, slots, status,
    starts_at, ends_at
  ) values (
    demo_opportunity_id,
    demo_campaign_id,
    demo_org_id,
    'Demo volunteer shift',
    'A labeled demo opportunity for testing volunteer signup flows.',
    10,
    'open',
    ((current_date + 7)::timestamp + time '17:00')::timestamptz,
    ((current_date + 7)::timestamp + time '20:00')::timestamptz
  ) on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    slots = excluded.slots,
    status = 'open',
    updated_at = now();

  insert into public.food_rescue_listings (
    id, organization_id, publisher_user_id, title, description,
    quantity, public_area, available_from, available_until, status
  ) values (
    demo_rescue_id,
    demo_org_id,
    demo_owner,
    'Demo surplus food listing',
    'A clearly labeled demo listing for testing the food rescue workflow.',
    'Demo quantity',
    'Demo public area',
    now(),
    now() + interval '2 hours',
    'open'
  ) on conflict (id) do update set
    title = excluded.title,
    description = excluded.description,
    status = 'open',
    updated_at = now();

  alter table public.campaigns enable trigger validate_campaign_insert;
  alter table public.organizations enable trigger validate_organization_insert;

  raise notice 'DEMO DATA LOADED: demo organization, campaign, opportunity, and rescue listing.';
end;
$$;

commit;
