-- Ramadan Connect real backend core schema.
-- Run after 20261208000000_auth_profiles_and_roles.sql and organizer/campaign migrations.

alter table public.user_roles
  drop constraint if exists user_roles_role_check;

alter table public.user_roles
  add constraint user_roles_role_check
  check (role in ('donor', 'volunteer', 'organizer', 'beneficiary', 'assistance_processor', 'admin'));

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_role text not null default 'member'
    check (member_role in ('owner', 'admin', 'manager', 'member')),
  status text not null default 'active'
    check (status in ('active', 'inactive', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.organizer_verifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  applicant_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'information_requested')),
  submitted_documents jsonb not null default '[]'::jsonb,
  reviewer_id uuid references auth.users(id) on delete set null,
  reviewer_note text check (reviewer_note is null or char_length(reviewer_note) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists organizer_verifications_org_status_idx
  on public.organizer_verifications (organization_id, status);

alter table public.campaigns
  add column if not exists submission_status text;

alter table public.campaign_updates
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  amount_pkr numeric(12,2) not null check (amount_pkr > 0),
  status text not null default 'pledged'
    check (status in ('pledged', 'received', 'cancelled')),
  coordination_note text check (coordination_note is null or char_length(coordination_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint donations_has_target
    check (campaign_id is not null or organization_id is not null)
);

create table if not exists public.in_kind_contributions (
  id uuid primary key default gen_random_uuid(),
  contributor_user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  offer_type text not null
    check (offer_type in ('food', 'grocery', 'goods', 'surplus_food')),
  description text not null check (char_length(btrim(description)) between 3 and 2000),
  quantity text check (quantity is null or char_length(quantity) <= 500),
  availability text check (availability is null or char_length(availability) <= 500),
  private_contact text check (private_contact is null or char_length(private_contact) <= 500),
  status text not null default 'submitted'
    check (status in ('submitted', 'in_coordination', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint in_kind_has_target
    check (campaign_id is not null or organization_id is not null)
);

create table if not exists public.volunteer_opportunities (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  description text not null check (char_length(btrim(description)) between 3 and 3000),
  slots integer not null default 0 check (slots >= 0 and slots <= 100000),
  status text not null default 'open'
    check (status in ('open', 'closed', 'cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint volunteer_opportunity_time_valid
    check (starts_at is null or ends_at is null or ends_at >= starts_at)
);

create table if not exists public.volunteer_applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.volunteer_opportunities(id) on delete cascade,
  applicant_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'submitted'
    check (status in ('submitted', 'confirmed', 'withdrawn', 'rejected')),
  application_note text check (application_note is null or char_length(application_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (opportunity_id, applicant_user_id)
);

create table if not exists public.assistance_requests (
  id uuid primary key default gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  assigned_processor_id uuid references auth.users(id) on delete set null,
  support_type text not null
    check (support_type in ('food', 'grocery', 'ration', 'eid_support', 'other')),
  household_size integer check (household_size is null or household_size between 1 and 30),
  public_area text check (public_area is null or char_length(public_area) <= 200),
  private_description text not null check (char_length(btrim(private_description)) between 3 and 3000),
  private_contact text not null check (char_length(btrim(private_contact)) between 3 and 500),
  status text not null default 'received'
    check (status in ('received', 'in_review', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.food_rescue_listings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  publisher_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  description text not null check (char_length(btrim(description)) between 3 and 3000),
  quantity text check (quantity is null or char_length(quantity) <= 500),
  public_area text check (public_area is null or char_length(public_area) <= 200),
  available_from timestamptz,
  available_until timestamptz,
  status text not null default 'open'
    check (status in ('open', 'claimed', 'expired', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rescue_time_valid
    check (available_from is null or available_until is null or available_until >= available_from)
);

create table if not exists public.food_rescue_claims (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.food_rescue_listings(id) on delete cascade,
  claimant_user_id uuid not null references auth.users(id) on delete cascade,
  private_contact text check (private_contact is null or char_length(private_contact) <= 500),
  status text not null default 'submitted'
    check (status in ('submitted', 'accepted', 'rejected', 'withdrawn', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, claimant_user_id)
);

create table if not exists public.saved_campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, campaign_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 140),
  body text not null check (char_length(btrim(body)) between 2 and 2000),
  type text not null default 'general'
    check (type in ('general', 'campaign', 'volunteer', 'contribution', 'assistance', 'moderation')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid references auth.users(id) on delete set null,
  target_type text not null check (target_type in ('campaign', 'organization', 'update', 'opportunity', 'rescue_listing', 'user')),
  target_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 1000),
  status text not null default 'open'
    check (status in ('open', 'in_review', 'resolved', 'dismissed')),
  resolution text check (resolution is null or char_length(resolution) <= 2000),
  reviewer_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (char_length(btrim(action)) between 2 and 100),
  target_type text not null check (char_length(btrim(target_type)) between 2 and 100),
  target_id uuid,
  reason text check (reason is null or char_length(reason) <= 2000),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists donations_donor_idx on public.donations(donor_user_id, created_at desc);
create index if not exists donations_campaign_idx on public.donations(campaign_id, status);
create index if not exists in_kind_contributor_idx on public.in_kind_contributions(contributor_user_id, created_at desc);
create index if not exists volunteer_opportunities_campaign_idx on public.volunteer_opportunities(campaign_id, status);
create index if not exists volunteer_applications_applicant_idx on public.volunteer_applications(applicant_user_id, status);
create index if not exists volunteer_applications_opportunity_idx on public.volunteer_applications(opportunity_id, status);
create index if not exists assistance_requests_requester_idx on public.assistance_requests(requester_user_id, status);
create index if not exists assistance_requests_processor_idx on public.assistance_requests(assigned_processor_id, status);
create index if not exists rescue_listings_status_idx on public.food_rescue_listings(status, available_until);
create index if not exists rescue_claims_listing_idx on public.food_rescue_claims(listing_id, status);
create index if not exists saved_campaigns_user_idx on public.saved_campaigns(user_id);
create index if not exists notifications_recipient_idx on public.notifications(recipient_user_id, created_at desc);
create index if not exists reports_status_idx on public.reports(status, created_at desc);
create index if not exists admin_audit_actor_idx on public.admin_audit_logs(actor_user_id, created_at desc);

create or replace function public.set_real_backend_updated_at()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.set_real_backend_updated_at() from public, anon, authenticated;

drop trigger if exists campaign_updates_updated_at on public.campaign_updates;
create trigger campaign_updates_updated_at before update on public.campaign_updates
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists organization_members_updated_at on public.organization_members;
create trigger organization_members_updated_at before update on public.organization_members
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists organizer_verifications_updated_at on public.organizer_verifications;
create trigger organizer_verifications_updated_at before update on public.organizer_verifications
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists donations_updated_at on public.donations;
create trigger donations_updated_at before update on public.donations
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists in_kind_contributions_updated_at on public.in_kind_contributions;
create trigger in_kind_contributions_updated_at before update on public.in_kind_contributions
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists volunteer_opportunities_updated_at on public.volunteer_opportunities;
create trigger volunteer_opportunities_updated_at before update on public.volunteer_opportunities
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists volunteer_applications_updated_at on public.volunteer_applications;
create trigger volunteer_applications_updated_at before update on public.volunteer_applications
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists assistance_requests_updated_at on public.assistance_requests;
create trigger assistance_requests_updated_at before update on public.assistance_requests
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists food_rescue_listings_updated_at on public.food_rescue_listings;
create trigger food_rescue_listings_updated_at before update on public.food_rescue_listings
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists food_rescue_claims_updated_at on public.food_rescue_claims;
create trigger food_rescue_claims_updated_at before update on public.food_rescue_claims
for each row execute function public.set_real_backend_updated_at();

drop trigger if exists reports_updated_at on public.reports;
create trigger reports_updated_at before update on public.reports
for each row execute function public.set_real_backend_updated_at();
