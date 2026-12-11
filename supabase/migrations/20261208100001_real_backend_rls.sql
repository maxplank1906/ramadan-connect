-- Ramadan Connect real backend Row Level Security policies.
-- These policies supplement the existing auth migration. UI route guards are not security.

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;
revoke all on function public.is_platform_admin() from public, anon, authenticated;
grant execute on function public.is_platform_admin() to authenticated;

create or replace function public.is_assistance_processor()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'assistance_processor'
  );
$$;
revoke all on function public.is_assistance_processor() from public, anon, authenticated;
grant execute on function public.is_assistance_processor() to authenticated;

create or replace function public.is_active_org_member(target_organization_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_organization_id
      and user_id = auth.uid()
      and status = 'active'
  ) or public.is_platform_admin();
$$;
revoke all on function public.is_active_org_member(uuid) from public, anon, authenticated;
grant execute on function public.is_active_org_member(uuid) to authenticated;

create or replace function public.can_manage_organization_members(target_organization_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_platform_admin() or exists (
    select 1 from public.organizations
    where id = target_organization_id and owner_id = auth.uid()
  );
$$;
revoke all on function public.can_manage_organization_members(uuid) from public, anon, authenticated;
grant execute on function public.can_manage_organization_members(uuid) to authenticated;

create or replace function public.can_manage_real_campaign(target_campaign_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.campaigns c
    where c.id = target_campaign_id
      and (
        c.owner_id = auth.uid()
        or public.is_active_org_member(c.organization_id)
      )
  ) or public.is_platform_admin();
$$;
revoke all on function public.can_manage_real_campaign(uuid) from public, anon, authenticated;
grant execute on function public.can_manage_real_campaign(uuid) to authenticated;

create or replace function public.write_admin_audit_log(
  action text,
  target_type text,
  target_id uuid,
  reason text default null,
  metadata jsonb default '{}'::jsonb
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare audit_id uuid;
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;
  insert into public.admin_audit_logs(actor_user_id, action, target_type, target_id, reason, metadata)
  values (auth.uid(), action, target_type, target_id, reason, coalesce(metadata, '{}'::jsonb))
  returning id into audit_id;
  return audit_id;
end;
$$;
revoke all on function public.write_admin_audit_log(text,text,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.write_admin_audit_log(text,text,uuid,text,jsonb) to authenticated;

create or replace function public.approve_organizer_verification(target_verification_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare organization_owner uuid;
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;

  update public.organizer_verifications
    set status = 'approved', reviewer_id = auth.uid(), updated_at = now()
    where id = target_verification_id and status = 'pending'
    returning organization_id into organization_owner;

  if not found then raise exception 'Verification is not pending'; end if;

  update public.organizations set verified = true where id = organization_owner;
  perform public.write_admin_audit_log('approve_organizer_verification', 'organizer_verification', target_verification_id);
end;
$$;
revoke all on function public.approve_organizer_verification(uuid) from public, anon, authenticated;
grant execute on function public.approve_organizer_verification(uuid) to authenticated;

create or replace function public.moderate_campaign_admin(target_campaign_id uuid, decision text, reason text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;
  if decision not in ('published', 'removed', 'closed') then
    raise exception 'Invalid campaign moderation decision';
  end if;

  update public.campaigns
    set status = case
          when decision = 'published' then 'Published'
          when decision = 'removed' then 'Rejected'
          else 'Completed'
        end,
        visibility = case when decision = 'published' then 'public' else visibility end,
        review_note = nullif(left(btrim(coalesce(reason, '')), 2000), '')
    where id = target_campaign_id;

  if not found then raise exception 'Campaign was not found'; end if;
  perform public.write_admin_audit_log(
    'moderate_campaign', 'campaign', target_campaign_id, reason,
    jsonb_build_object('decision', decision)
  );
end;
$$;
revoke all on function public.moderate_campaign_admin(uuid,text,text) from public, anon, authenticated;
grant execute on function public.moderate_campaign_admin(uuid,text,text) to authenticated;

create or replace function public.record_assistance_access(target_request_id uuid, action text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not (
    exists (
      select 1 from public.assistance_requests r
      where r.id = target_request_id
        and (r.requester_user_id = auth.uid()
          or r.assigned_processor_id = auth.uid())
    ) or public.is_assistance_processor()
  ) then
    raise exception 'Assistance request access denied' using errcode = '42501';
  end if;

  insert into public.admin_audit_logs(actor_user_id, action, target_type, target_id, metadata)
  values (auth.uid(), action, 'assistance_request', target_request_id, '{}'::jsonb);
end;
$$;
revoke all on function public.record_assistance_access(uuid,text) from public, anon, authenticated;
grant execute on function public.record_assistance_access(uuid,text) to authenticated;

-- Table grants. Access is deliberately narrow and RLS remains the enforcement boundary.
alter table public.organization_members enable row level security;
alter table public.organizer_verifications enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_updates enable row level security;
alter table public.donations enable row level security;
alter table public.in_kind_contributions enable row level security;
alter table public.volunteer_opportunities enable row level security;
alter table public.volunteer_applications enable row level security;
alter table public.assistance_requests enable row level security;
alter table public.food_rescue_listings enable row level security;
alter table public.food_rescue_claims enable row level security;
alter table public.saved_campaigns enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.admin_audit_logs enable row level security;

revoke all on public.organization_members from anon, authenticated;
revoke all on public.organizer_verifications from anon, authenticated;
revoke all on public.donations from anon, authenticated;
revoke all on public.in_kind_contributions from anon, authenticated;
revoke all on public.volunteer_applications from anon, authenticated;
revoke all on public.assistance_requests from anon, authenticated;
revoke all on public.food_rescue_claims from anon, authenticated;
revoke all on public.saved_campaigns from anon, authenticated;
revoke all on public.notifications from anon, authenticated;
revoke all on public.reports from anon, authenticated;
revoke all on public.admin_audit_logs from anon, authenticated;

grant select, insert, update on public.organization_members to authenticated;
grant select on public.organizer_verifications to authenticated;
grant select, insert, update on public.donations to authenticated;
grant select, insert, update on public.in_kind_contributions to authenticated;
grant select, insert, update on public.volunteer_applications to authenticated;
grant select, insert, update on public.assistance_requests to authenticated;
grant select, insert, update on public.food_rescue_claims to authenticated;
grant select, insert, delete on public.saved_campaigns to authenticated;
grant select, update on public.notifications to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select on public.admin_audit_logs to authenticated;

-- organizations
alter table public.organizations enable row level security;
revoke all on public.organizations from anon;
drop policy if exists organizations_public_read on public.organizations;
create policy organizations_public_read on public.organizations for select to anon using (true);
drop policy if exists organizations_owner_member_admin_read on public.organizations;
create policy organizations_owner_member_admin_read on public.organizations for select to authenticated
  using (
    owner_id = auth.uid()
    or public.is_active_org_member(id)
    or public.is_platform_admin()
  );

-- Expose only approved presentation fields to public clients. The view owner
-- supplies access to these columns while direct table access remains restricted.
create or replace view public.public_organizations
with (security_barrier = true) as
  select id, name, city, description, verified
  from public.organizations;
grant select on public.public_organizations to anon, authenticated;

-- organization members
 drop policy if exists organization_members_self_or_admin on public.organization_members;
create policy organization_members_self_or_admin on public.organization_members for select to authenticated
  using (user_id = auth.uid() or public.is_active_org_member(organization_id));
drop policy if exists organization_members_create_owner on public.organization_members;
create policy organization_members_create_owner on public.organization_members for insert to authenticated
  with check (
    public.is_platform_admin()
    or (
      exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid())
      and member_role in ('owner', 'admin', 'manager', 'member')
    )
  );
drop policy if exists organization_members_update_owner on public.organization_members;
create policy organization_members_update_owner on public.organization_members for update to authenticated
  using (public.can_manage_organization_members(organization_id))
  with check (public.can_manage_organization_members(organization_id));
drop policy if exists organization_members_delete_owner on public.organization_members;
create policy organization_members_delete_owner on public.organization_members for delete to authenticated
  using (public.can_manage_organization_members(organization_id));

-- organizer verifications: applicants and admins only
 drop policy if exists organizer_verifications_applicant_admin on public.organizer_verifications;
create policy organizer_verifications_applicant_admin on public.organizer_verifications for select to authenticated
  using (applicant_user_id = auth.uid() or public.is_platform_admin());

-- campaigns: public read, owner/member/admin management
 drop policy if exists campaigns_public_read_real on public.campaigns;
create policy campaigns_public_read_real on public.campaigns for select to anon, authenticated
  using (status = 'Published' and visibility = 'public');
drop policy if exists campaigns_owner_member_admin_read on public.campaigns;
create policy campaigns_owner_member_admin_read on public.campaigns for select to authenticated
  using (owner_id = auth.uid() or public.is_active_org_member(organization_id));
drop policy if exists campaigns_owner_member_insert on public.campaigns;
create policy campaigns_owner_member_insert on public.campaigns for insert to authenticated
  with check (
    owner_id = auth.uid()
    and (
      organization_id is not null
      and public.is_active_org_member(organization_id)
    )
  );
drop policy if exists campaigns_owner_member_update on public.campaigns;
create policy campaigns_owner_member_update on public.campaigns for update to authenticated
  using (owner_id = auth.uid() or public.is_active_org_member(organization_id))
  with check (owner_id = auth.uid() or public.is_active_org_member(organization_id));

-- campaign updates: public read for published campaigns; managers can write
 drop policy if exists campaign_updates_public_read on public.campaign_updates;
create policy campaign_updates_public_read on public.campaign_updates for select to anon, authenticated
  using (exists (
    select 1 from public.campaigns c
    where c.id = campaign_id and c.status = 'Published' and c.visibility = 'public'
  ));
drop policy if exists campaign_updates_manager on public.campaign_updates;
create policy campaign_updates_manager on public.campaign_updates for all to authenticated
  using (public.can_manage_real_campaign(campaign_id))
  with check (public.can_manage_real_campaign(campaign_id));

-- donations: owner and campaign managers can coordinate
 drop policy if exists donations_owner_read on public.donations;
create policy donations_owner_read on public.donations for select to authenticated
  using (donor_user_id = auth.uid() or public.can_manage_real_campaign(campaign_id));
drop policy if exists donations_owner_insert on public.donations;
create policy donations_owner_insert on public.donations for insert to authenticated
  with check (donor_user_id = auth.uid());
drop policy if exists donations_owner_update on public.donations;
create policy donations_owner_update on public.donations for update to authenticated
  using (donor_user_id = auth.uid() or public.can_manage_real_campaign(campaign_id))
  with check (donor_user_id = auth.uid() or public.can_manage_real_campaign(campaign_id));

-- in-kind contributions: private owner/coordinator only
 drop policy if exists in_kind_owner_manager on public.in_kind_contributions;
create policy in_kind_owner_manager on public.in_kind_contributions for all to authenticated
  using (
    contributor_user_id = auth.uid()
    or public.can_manage_real_campaign(campaign_id)
    or (organization_id is not null and public.is_active_org_member(organization_id))
  )
  with check (
    contributor_user_id = auth.uid()
    or public.can_manage_real_campaign(campaign_id)
    or (organization_id is not null and public.is_active_org_member(organization_id))
  );

-- volunteer opportunities: public read when parent campaign published
 drop policy if exists volunteer_opportunities_public on public.volunteer_opportunities;
create policy volunteer_opportunities_public on public.volunteer_opportunities for select to anon, authenticated
  using (exists (
    select 1 from public.campaigns c
    where c.id = campaign_id and c.status = 'Published' and c.visibility = 'public'
  ));
drop policy if exists volunteer_opportunities_manager on public.volunteer_opportunities;
create policy volunteer_opportunities_manager on public.volunteer_opportunities for all to authenticated
  using (public.can_manage_real_campaign(campaign_id))
  with check (public.can_manage_real_campaign(campaign_id));

-- volunteer applications: applicant plus manager
 drop policy if exists volunteer_applications_owner_manager on public.volunteer_applications;
create policy volunteer_applications_owner_manager on public.volunteer_applications for all to authenticated
  using (
    applicant_user_id = auth.uid()
    or exists (
      select 1 from public.volunteer_opportunities o
      where o.id = opportunity_id and public.can_manage_real_campaign(o.campaign_id)
    )
  )
  with check (
    applicant_user_id = auth.uid()
    or exists (
      select 1 from public.volunteer_opportunities o
      where o.id = opportunity_id and public.can_manage_real_campaign(o.campaign_id)
    )
  );

-- assistance requests: requester, assigned processor, or explicit processor role only
 drop policy if exists assistance_requests_private on public.assistance_requests;
create policy assistance_requests_private on public.assistance_requests for all to authenticated
  using (
    requester_user_id = auth.uid()
    or assigned_processor_id = auth.uid()
    or public.is_assistance_processor()
  )
  with check (
    requester_user_id = auth.uid()
    or assigned_processor_id = auth.uid()
    or public.is_assistance_processor()
  );

-- rescue listings: public open listings; publishers/manage org
 drop policy if exists rescue_listings_public on public.food_rescue_listings;
create policy rescue_listings_public on public.food_rescue_listings for select to anon, authenticated
  using (status = 'open');
drop policy if exists rescue_listings_publisher on public.food_rescue_listings;
create policy rescue_listings_publisher on public.food_rescue_listings for all to authenticated
  using (
    publisher_user_id = auth.uid()
    or (organization_id is not null and public.is_active_org_member(organization_id))
  )
  with check (
    publisher_user_id = auth.uid()
    or (organization_id is not null and public.is_active_org_member(organization_id))
  );

-- rescue claims: claimant and listing publisher/org member
 drop policy if exists rescue_claims_owner_manager on public.food_rescue_claims;
create policy rescue_claims_owner_manager on public.food_rescue_claims for all to authenticated
  using (
    claimant_user_id = auth.uid()
    or exists (
      select 1 from public.food_rescue_listings l
      where l.id = listing_id
        and (l.publisher_user_id = auth.uid()
          or (l.organization_id is not null and public.is_active_org_member(l.organization_id)))
    )
  )
  with check (
    claimant_user_id = auth.uid()
    or exists (
      select 1 from public.food_rescue_listings l
      where l.id = listing_id
        and (l.publisher_user_id = auth.uid()
          or (l.organization_id is not null and public.is_active_org_member(l.organization_id)))
    )
  );

-- saved campaigns and notifications
 drop policy if exists saved_campaigns_owner on public.saved_campaigns;
create policy saved_campaigns_owner on public.saved_campaigns for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
drop policy if exists notifications_owner_read on public.notifications;
create policy notifications_owner_read on public.notifications for select to authenticated
  using (recipient_user_id = auth.uid());
drop policy if exists notifications_owner_update on public.notifications;
create policy notifications_owner_update on public.notifications for update to authenticated
  using (recipient_user_id = auth.uid())
  with check (recipient_user_id = auth.uid());

-- reports: submitter/admin read; only admins resolve
 drop policy if exists reports_submitter_admin on public.reports;
create policy reports_submitter_admin on public.reports for select to authenticated
  using (reporter_user_id = auth.uid() or public.is_platform_admin());
drop policy if exists reports_insert_owner on public.reports;
create policy reports_insert_owner on public.reports for insert to authenticated
  with check (reporter_user_id = auth.uid());
drop policy if exists reports_admin_update on public.reports;
create policy reports_admin_update on public.reports for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- audit log: administrator read only; append through audited security-definer functions
 drop policy if exists admin_audit_admin_read on public.admin_audit_logs;
create policy admin_audit_admin_read on public.admin_audit_logs for select to authenticated
  using (public.is_platform_admin());
