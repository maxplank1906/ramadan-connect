-- Campaign-specific priced pledges with private donation line items.
-- Apply after 20261211090000_donation_checkout.sql.

create table if not exists public.campaign_donation_plans (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 100),
  description text not null default '' check (char_length(description) <= 500),
  price_pkr integer not null check (price_pkr between 1 and 5000000),
  meals_provided integer not null default 0 check (meals_provided between 0 and 100000),
  icon text not null default 'utensils'
    check (icon in ('utensils', 'cooking-pot', 'package', 'gift', 'truck', 'droplets')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, name)
);

create index if not exists campaign_donation_plans_campaign_active_idx
  on public.campaign_donation_plans(campaign_id, active, created_at);

create table if not exists public.donation_line_items (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete cascade,
  plan_id uuid references public.campaign_donation_plans(id) on delete set null,
  plan_name text not null check (char_length(plan_name) between 3 and 100),
  quantity integer not null check (quantity between 1 and 50),
  unit_price_pkr integer not null check (unit_price_pkr > 0),
  meals_provided integer not null default 0 check (meals_provided >= 0),
  created_at timestamptz not null default now(),
  unique (donation_id, plan_id)
);

create index if not exists donation_line_items_donation_idx
  on public.donation_line_items(donation_id);

alter table public.campaign_donation_plans enable row level security;
alter table public.donation_line_items enable row level security;
revoke all on public.campaign_donation_plans from anon, authenticated;
revoke all on public.donation_line_items from anon, authenticated;
grant select on public.campaign_donation_plans to anon, authenticated;
grant insert, update, delete on public.campaign_donation_plans to authenticated;
grant select on public.donation_line_items to authenticated;

drop policy if exists campaign_donation_plans_public_read on public.campaign_donation_plans;
create policy campaign_donation_plans_public_read on public.campaign_donation_plans
for select to anon, authenticated
using (
  active and exists (
    select 1 from public.campaigns c
    where c.id = campaign_id and c.status = 'Published' and c.visibility = 'public'
  )
);

drop policy if exists campaign_donation_plans_manager_read on public.campaign_donation_plans;
create policy campaign_donation_plans_manager_read on public.campaign_donation_plans
for select to authenticated
using (exists (
  select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()
));

drop policy if exists campaign_donation_plans_manager_write on public.campaign_donation_plans;
create policy campaign_donation_plans_manager_write on public.campaign_donation_plans
for all to authenticated
using (exists (
  select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()
))
with check (exists (
  select 1 from public.campaigns c where c.id = campaign_id and c.owner_id = auth.uid()
));

drop policy if exists donation_line_items_donor_manager_read on public.donation_line_items;
create policy donation_line_items_donor_manager_read on public.donation_line_items
for select to authenticated
using (exists (
  select 1 from public.donations d
  where d.id = donation_id
    and (d.donor_user_id = auth.uid() or public.can_manage_real_campaign(d.campaign_id))
));

create or replace function public.campaign_donation_plan_templates(target_category text)
returns table (
  name text,
  description text,
  price_pkr integer,
  meals_provided integer,
  icon text
) language sql stable set search_path = public, pg_temp as $$
  select template.name, template.description, template.price_pkr, template.meals_provided, template.icon
  from (values
    ('Iftar', 'Iftar meal box', 'A complete meal for one person.', 300, 1, 'utensils'),
    ('Iftar', 'Biryani pot', 'A family-size pot serving ten people.', 3000, 10, 'cooking-pot'),
    ('Iftar', 'Pulao deg', 'A shared pot of pulao for twenty people.', 6000, 20, 'cooking-pot'),
    ('Iftar', 'Dates and juice pack', 'Dates and juice for five people.', 1500, 5, 'package'),
    ('Iftar', 'Water case', 'Drinking water for a community table.', 1200, 0, 'droplets'),
    ('Sehri', 'Paratha and egg meal', 'A filling sehri for one person.', 350, 1, 'utensils'),
    ('Sehri', 'Sehri meal box', 'A complete sehri meal for one person.', 400, 1, 'utensils'),
    ('Sehri', 'Milk and tea pack', 'Milk and tea supplies for a household.', 1000, 0, 'package'),
    ('Ration', 'Monthly family ration kit', 'Staples for a family for one month.', 5000, 0, 'package'),
    ('Ration', 'Flour bag', 'A 10 kg bag of flour.', 1800, 0, 'package'),
    ('Ration', 'Cooking-oil tin', 'A 5 litre cooking-oil tin.', 2800, 0, 'package'),
    ('Food distribution', 'Meal distribution pack', 'Prepared meals for five people.', 1500, 5, 'utensils'),
    ('Food distribution', 'Packaging pack', 'Containers and bags for distribution.', 900, 0, 'package'),
    ('Eid support', 'Child’s Eid outfit', 'A new outfit for one child.', 3500, 0, 'gift'),
    ('Eid support', 'Eidi envelope', 'A small Eid gift for one child.', 1000, 0, 'gift'),
    ('Food rescue', 'Food rescue delivery run', 'Fuel and delivery supplies for a rescue run.', 2500, 0, 'truck'),
    ('Food rescue', 'Packaging pack', 'Food-safe packaging for rescued meals.', 1200, 0, 'package')
  ) as template(category, name, description, price_pkr, meals_provided, icon)
  where template.category = target_category;
$$;
revoke all on function public.campaign_donation_plan_templates(text) from public, anon, authenticated;

create or replace function public.seed_campaign_donation_plans()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.campaign_donation_plans(campaign_id, name, description, price_pkr, meals_provided, icon)
  select new.id, template.name, template.description, template.price_pkr, template.meals_provided, template.icon
  from public.campaign_donation_plan_templates(new.category) as template
  on conflict (campaign_id, name) do nothing;
  return new;
end;
$$;
revoke all on function public.seed_campaign_donation_plans() from public, anon, authenticated;

drop trigger if exists seed_campaign_donation_plans on public.campaigns;
create trigger seed_campaign_donation_plans
after insert on public.campaigns
for each row execute function public.seed_campaign_donation_plans();

insert into public.campaign_donation_plans(campaign_id, name, description, price_pkr, meals_provided, icon)
select c.id, template.name, template.description, template.price_pkr, template.meals_provided, template.icon
from public.campaigns c
cross join lateral public.campaign_donation_plan_templates(c.category) as template
on conflict (campaign_id, name) do nothing;

drop trigger if exists campaign_donation_plans_updated_at on public.campaign_donation_plans;
create trigger campaign_donation_plans_updated_at before update on public.campaign_donation_plans
for each row execute function public.set_real_backend_updated_at();

-- Replace the amount-based function with a server-priced plan selection.
drop function if exists public.create_campaign_donation(uuid, numeric, text, boolean, text, text);

create or replace function public.create_campaign_donation(
  target_campaign_id uuid,
  selected_plans jsonb,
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
  plan_entry jsonb;
  selected_plan_id uuid;
  selected_quantity integer;
  selected_plan public.campaign_donation_plans%rowtype;
  selected_ids uuid[] := array[]::uuid[];
  item_snapshots jsonb := '[]'::jsonb;
  total numeric := 0;
  donation_id uuid;
  receipt_reference text;
  donation_created_at timestamptz;
begin
  if donor is null then
    raise exception 'Sign in to complete your donation' using errcode = '42501';
  end if;
  if selected_plans is null or jsonb_typeof(selected_plans) <> 'array' then
    raise exception 'Choose at least one donation plan.' using errcode = '22023';
  end if;
  if jsonb_array_length(selected_plans) < 1 or jsonb_array_length(selected_plans) > 20 then
    raise exception 'Choose at least one donation plan.' using errcode = '22023';
  end if;
  if method is null or method not in ('jazzcash', 'easypaisa', 'card', 'bank_transfer') then
    raise exception 'Choose a supported payment method' using errcode = '22023';
  end if;
  if last4 is not null and last4 !~ '^[0-9]{4}$' then
    raise exception 'Invalid payment reference digits' using errcode = '22023';
  end if;

  select c.organization_id into campaign_org
  from public.campaigns c
  where c.id = target_campaign_id and c.status = 'Published' and c.visibility = 'public';
  if not found then
    raise exception 'This campaign is not accepting donations' using errcode = 'P0001';
  end if;

  for plan_entry in select value from jsonb_array_elements(selected_plans)
  loop
    begin
      selected_plan_id := (plan_entry->>'plan_id')::uuid;
      selected_quantity := (plan_entry->>'quantity')::integer;
    exception when others then
      raise exception 'One of the selected donation plans is invalid.' using errcode = '22023';
    end;

    if selected_quantity is null or selected_quantity < 1 or selected_quantity > 50 then
      raise exception 'Choose between 1 and 50 of each plan.' using errcode = '22023';
    end if;
    if selected_plan_id = any(selected_ids) then
      raise exception 'Each donation plan can only appear once.' using errcode = '22023';
    end if;
    selected_ids := array_append(selected_ids, selected_plan_id);

    select * into selected_plan
    from public.campaign_donation_plans p
    where p.id = selected_plan_id
      and p.campaign_id = target_campaign_id
      and p.active;
    if not found then
      raise exception 'A selected donation plan is no longer available.' using errcode = 'P0001';
    end if;

    total := total + selected_plan.price_pkr * selected_quantity;
    if total > 5000000 then
      raise exception 'Donation total cannot exceed PKR 5,000,000.' using errcode = '22023';
    end if;
    item_snapshots := item_snapshots || jsonb_build_array(jsonb_build_object(
      'plan_id', selected_plan.id,
      'plan_name', selected_plan.name,
      'quantity', selected_quantity,
      'unit_price_pkr', selected_plan.price_pkr,
      'meals_provided', selected_plan.meals_provided
    ));
  end loop;

  if total < 100 then
    raise exception 'Donation total must be at least PKR 100.' using errcode = '22023';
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

  insert into public.donations as d (
    donor_user_id, campaign_id, organization_id, amount_pkr, status,
    payment_method, is_anonymous, donor_message, donor_display_name, payment_last4
  ) values (
    donor, target_campaign_id, campaign_org, total, 'received',
    method, coalesce(anonymous, false), clean_message,
    case when coalesce(anonymous, false) then null else left(coalesce(display_name, 'A supporter'), 60) end,
    last4
  )
  returning d.id, d.reference_code, d.created_at
  into donation_id, receipt_reference, donation_created_at;

  for plan_entry in select value from jsonb_array_elements(item_snapshots)
  loop
    insert into public.donation_line_items (
      donation_id, plan_id, plan_name, quantity, unit_price_pkr, meals_provided
    ) values (
      donation_id, (plan_entry->>'plan_id')::uuid, plan_entry->>'plan_name',
      (plan_entry->>'quantity')::integer, (plan_entry->>'unit_price_pkr')::integer,
      (plan_entry->>'meals_provided')::integer
    );
  end loop;

  return query select donation_id, receipt_reference, total, method,
    coalesce(anonymous, false), clean_message, donation_created_at;
end;
$$;
revoke all on function public.create_campaign_donation(uuid, jsonb, text, boolean, text, text) from public, anon, authenticated;
grant execute on function public.create_campaign_donation(uuid, jsonb, text, boolean, text, text) to authenticated;
