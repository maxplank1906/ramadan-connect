-- An anonymous gift should not reveal details through its public message.
create or replace view public.campaign_recent_supporters
with (security_barrier = true) as
  select d.id, d.campaign_id,
         case when d.is_anonymous then null else d.donor_display_name end as display_name,
         d.is_anonymous, d.amount_pkr,
         case when d.is_anonymous then null else d.donor_message end as donor_message,
         d.created_at
  from public.donations d
  join public.campaigns c on c.id = d.campaign_id
  where d.status = 'received' and c.status = 'Published' and c.visibility = 'public';

grant select on public.campaign_recent_supporters to anon, authenticated;
