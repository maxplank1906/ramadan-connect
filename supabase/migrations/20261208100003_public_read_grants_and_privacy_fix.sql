-- Fix anonymous public-read grants and tighten public privacy boundaries.
-- Apply after 20261208100002_profiles_hardening.sql.

-- 1. Restore anon SELECT grants on tables that already have public-read RLS policies.
--    Without these grants, PostgREST returns HTTP 401 (42501 permission denied) for visitors.
grant select on public.campaigns to anon;
grant select on public.campaign_updates to anon;
grant select on public.volunteer_opportunities to anon, authenticated;
grant insert, update, delete on public.volunteer_opportunities to authenticated;
grant select on public.food_rescue_listings to anon, authenticated;
grant insert, update, delete on public.food_rescue_listings to authenticated;

-- 2. Public profile reads are denied by policy; also remove the table-level anon privilege.
revoke all on public.profiles from anon;

-- 3. Organizations: public clients should normally read public.public_organizations.
--    Campaign queries embed organizations(name, verified), so anon also needs
--    column-level access to the same presentation fields the view exposes.
--    Contact fields and owner_id remain unreadable to anonymous visitors.
revoke all on public.organizations from anon;
grant select (id, name, city, description, verified) on public.organizations to anon;
