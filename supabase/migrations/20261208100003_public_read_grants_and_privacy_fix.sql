-- Fix anonymous public-read grants and tighten public privacy boundaries.
-- Apply in Supabase SQL Editor after 20261208100002_profiles_hardening.sql.

-- 1. Restore anon SELECT grants on tables that already have public-read RLS policies.
--    Without these grants, PostgREST returns HTTP 401 (42501 permission denied) for visitors.
grant select on public.campaigns to anon;
grant select on public.campaign_updates to anon;
grant select on public.volunteer_opportunities to anon, authenticated;
grant insert, update, delete on public.volunteer_opportunities to authenticated;
grant select on public.food_rescue_listings to anon, authenticated;
grant insert, update, delete on public.food_rescue_listings to authenticated;

-- 2. Tighten public.profiles: anon should not have table-level SELECT privilege at all.
revoke all on public.profiles from anon;

-- 3. Tighten public.organizations: restrict anon to non-sensitive display columns only,
--    keeping contact_email, contact_phone, and owner_id private from anonymous reads.
revoke all on public.organizations from anon;
grant select (id, name, city, description, verified, created_at) on public.organizations to anon;
