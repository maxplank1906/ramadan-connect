-- SAMPLE DATA FOR DEVELOPMENT AND DEMONSTRATION ONLY.
--
-- Creates sign-in-ready development demo accounts (emails on the reserved
-- ".invalid" domain), six sample organizations, twelve published Ramadan
-- campaigns across Pakistani cities, volunteer shifts, updates, donations
-- and volunteer sign-ups. Every demo account uses the password documented in
-- README.md. Never run this script against production.
--
-- Every organization, person and amount here is fictional. Campaigns are flagged
-- with is_sample = true so the interface can label them.
-- The script is idempotent: rerunning it refreshes the same records.
-- Requires migration 20261211090000_donation_checkout.sql.
-- Do not run against a production project.

begin;

create extension if not exists pgcrypto with schema extensions;

-- Seed triggers enforce "the signed-in organizer creates their own records".
-- The seed runs as the database owner with no signed-in user, so pause them.
alter table public.organizations disable trigger validate_organization_insert;
alter table public.campaigns disable trigger validate_campaign_insert;
alter table public.campaigns disable trigger protect_campaign_authority_fields;
alter table public.volunteer_applications disable trigger validate_volunteer_application;
alter table public.profiles disable trigger protect_profile_authority_fields;

-- 1. Seed accounts ---------------------------------------------------------------
create temporary table seed_accounts (
  id uuid primary key, email text, full_name text, kind text
) on commit drop;

insert into seed_accounts values
  ('5eed0000-0000-4000-8000-000000000001', 'seed.organizer.1@ramadan-connect.invalid', 'Seed Organizer (Islamabad)', 'organizer'),
  ('5eed0000-0000-4000-8000-000000000002', 'seed.organizer.2@ramadan-connect.invalid', 'Seed Organizer (Rawalpindi)', 'organizer'),
  ('5eed0000-0000-4000-8000-000000000003', 'seed.organizer.3@ramadan-connect.invalid', 'Seed Organizer (Lahore)', 'organizer'),
  ('5eed0000-0000-4000-8000-000000000004', 'seed.organizer.4@ramadan-connect.invalid', 'Seed Organizer (Karachi)', 'organizer'),
  ('5eed0000-0000-4000-8000-000000000005', 'seed.organizer.5@ramadan-connect.invalid', 'Seed Organizer (Multan)', 'organizer'),
  ('5eed0000-0000-4000-8000-000000000006', 'seed.organizer.6@ramadan-connect.invalid', 'Seed Organizer (Peshawar)', 'organizer'),
  ('5eed0000-0000-4000-8000-000000000101', 'seed.donor.1@ramadan-connect.invalid', 'Ayesha Khan', 'donor'),
  ('5eed0000-0000-4000-8000-000000000102', 'seed.donor.2@ramadan-connect.invalid', 'Bilal Rehman', 'donor'),
  ('5eed0000-0000-4000-8000-000000000103', 'seed.donor.3@ramadan-connect.invalid', 'Hira Saleem', 'donor'),
  ('5eed0000-0000-4000-8000-000000000104', 'seed.donor.4@ramadan-connect.invalid', 'Usman Tariq', 'donor'),
  ('5eed0000-0000-4000-8000-000000000105', 'seed.donor.5@ramadan-connect.invalid', 'Mahnoor Abbasi', 'donor'),
  ('5eed0000-0000-4000-8000-000000000106', 'seed.donor.6@ramadan-connect.invalid', 'Faisal Qureshi', 'donor'),
  ('5eed0000-0000-4000-8000-000000000107', 'seed.donor.7@ramadan-connect.invalid', 'Sana Mirza', 'donor'),
  ('5eed0000-0000-4000-8000-000000000108', 'seed.donor.8@ramadan-connect.invalid', 'Hamza Naqvi', 'donor'),
  ('5eed0000-0000-4000-8000-000000000201', 'seed.volunteer@ramadan-connect.invalid', 'Seed Volunteer', 'volunteer'),
  ('5eed0000-0000-4000-8000-000000000301', 'seed.admin@ramadan-connect.invalid', 'Seed Administrator', 'admin');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user
)
select '00000000-0000-0000-0000-000000000000', s.id, 'authenticated', 'authenticated', s.email,
       extensions.crypt('RamadanDemo2027!', extensions.gen_salt('bf')), now(),
       '', '', '', '',
       '{"provider":"email","providers":["email"],"seed_account":true}'::jsonb,
       jsonb_build_object('full_name', s.full_name, 'seed_account', true),
       now() - interval '30 days', now(), false
from seed_accounts s
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  banned_until = null,
  updated_at = now();

update public.profiles p
   set full_name = s.full_name,
       requested_activities = case
         when s.kind = 'donor' then array['donor']::text[]
         when s.kind = 'volunteer' then array['volunteer']::text[]
         when s.kind = 'organizer' then array['organizer']::text[]
         else '{}'::text[]
       end,
       organizer_status = case when s.kind = 'organizer' then 'verified' else p.organizer_status end
  from seed_accounts s
 where p.user_id = s.id;

insert into public.user_roles (user_id, role)
select id, 'organizer' from seed_accounts where kind = 'organizer'
on conflict do nothing;

insert into public.user_roles (user_id, role)
select id, kind from seed_accounts where kind in ('donor', 'volunteer', 'admin')
on conflict do nothing;

-- 2. Organizations (one per seed organizer; owner_id is unique) --------------------
insert into public.organizations (id, owner_id, name, city, contact_email, contact_phone, description, verified)
values
  ('5eed1000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000001', 'Bazm-e-Dastarkhwan Islamabad', 'Islamabad',
   'seed.organizer.1@ramadan-connect.invalid', null,
   'Neighbourhood volunteers running iftar tables and sehri boxes across the G-sectors. Sample organization seeded for demonstration.', true),
  ('5eed1000-0000-4000-8000-000000000002', '5eed0000-0000-4000-8000-000000000002', 'Roshan Raah Welfare Society', 'Rawalpindi',
   'seed.organizer.2@ramadan-connect.invalid', null,
   'Ration packs and roadside iftar for daily-wage workers in Rawalpindi. Sample organization seeded for demonstration.', true),
  ('5eed1000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000003', 'Hamsaya Food Network', 'Lahore',
   'seed.organizer.3@ramadan-connect.invalid', null,
   'Rescues surplus food from wedding halls and caterers and runs Eid support in old Lahore. Sample organization seeded for demonstration.', true),
  ('5eed1000-0000-4000-8000-000000000004', '5eed0000-0000-4000-8000-000000000004', 'Khidmat-e-Shehr Trust', 'Karachi',
   'seed.organizer.4@ramadan-connect.invalid', null,
   'Ration kits, bakery surplus runs and iftar for coastal communities in Karachi. Sample organization seeded for demonstration.', true),
  ('5eed1000-0000-4000-8000-000000000005', '5eed0000-0000-4000-8000-000000000005', 'Multan Khair Foundation', 'Other',
   'seed.organizer.5@ramadan-connect.invalid', null,
   'Eid gift packs and community meals in Multan. Sample organization seeded for demonstration.', false),
  ('5eed1000-0000-4000-8000-000000000006', '5eed0000-0000-4000-8000-000000000006', 'Sahar Students'' Iftar Circle', 'Other',
   'seed.organizer.6@ramadan-connect.invalid', null,
   'University students cooking iftar for hostel residents in Peshawar. Sample organization seeded for demonstration.', false)
on conflict (id) do update set
  name = excluded.name, city = excluded.city, contact_email = excluded.contact_email,
  description = excluded.description, verified = excluded.verified, updated_at = now();

insert into public.organization_members (organization_id, user_id, member_role, status)
select o.id, o.owner_id, 'owner', 'active'
from public.organizations o where o.id::text like '5eed1000-%'
on conflict (organization_id, user_id) do update set member_role = 'owner', status = 'active';

-- 3. Campaigns --------------------------------------------------------------------
insert into public.campaigns (
  id, organization_id, owner_id, title, category, description, cover_image_url,
  location, city, event_date, start_time, end_time,
  meal_target, confirmed_meals_distributed, required_volunteers, required_resources,
  contact_details, visibility, status, funding_target_pkr, latitude, longitude, is_sample
) values
  ('5eed2000-0000-4000-8000-000000000001', '5eed1000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000001',
   'Iftar Dastarkhwan at G-9 Markaz', 'Iftar',
   'Every evening of the second ashra we lay a 120-seat dastarkhwan beside G-9 Markaz for labourers, rickshaw drivers and students who cannot get home before maghrib. Each plate has dates, fruit chaat, pakoras, a hot main of chicken pulao or daal chawal, and rooh afza. PKR 300 covers one complete iftar plate.',
   'https://images.pexels.com/photos/20475944/pexels-photo-20475944/free-photo-of-people-on-dinner-during-ramadan.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'G-9 Markaz, Islamabad', 'Islamabad', '2027-02-12', '17:30', '19:30',
   1200, 0, 24, 'Dates and fruit, Rice and chicken for pulao, Disposable plates and glasses, Serving volunteers',
   'seed.organizer.1@ramadan-connect.invalid', 'public', 'Published', 360000, 33.69260, 73.02830, true),
  ('5eed2000-0000-4000-8000-000000000002', '5eed1000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000001',
   'Sehri boxes for PIMS hospital attendants', 'Sehri',
   'Families staying overnight with patients at PIMS often have nowhere to eat before dawn. We pack 600 sehri boxes over the month with paratha, omelette or aloo bhujia, yoghurt, a banana and water, and hand them out at the attendants'' waiting area from 3:30 AM.',
   'https://images.pexels.com/photos/20488301/pexels-photo-20488301/free-photo-of-food-and-drinks-served-for-ramadan.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'PIMS, G-8/3, Islamabad', 'Islamabad', '2027-02-15', '03:00', '05:00',
   600, 0, 12, 'Parathas and eggs, Yoghurt and fruit, Bottled water, Food-safe boxes',
   'seed.organizer.1@ramadan-connect.invalid', 'public', 'Published', 210000, 33.70010, 73.04790, true),
  ('5eed2000-0000-4000-8000-000000000003', '5eed1000-0000-4000-8000-000000000002', '5eed0000-0000-4000-8000-000000000002',
   'Ramadan ration packs for daily-wage families', 'Ration',
   'Before the first roza we deliver 300 month-long ration packs to daily-wage households in Dhok Hassu and Dhok Kala Khan. Each PKR 2,500 pack holds 10 kg atta, 5 kg rice, 2 kg daal, 3 litres ghee, sugar, tea and dates. Families are referred by mohalla committees and collect with a token, privately.',
   'https://images.pexels.com/photos/6590933/pexels-photo-6590933.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Dhok Hassu, Rawalpindi', 'Rawalpindi', '2027-02-05', '10:00', '14:00',
   0, 0, 16, 'Atta and rice, Daal and ghee, Sugar tea and dates, Packing volunteers',
   'seed.organizer.2@ramadan-connect.invalid', 'public', 'Published', 750000, 33.62050, 73.05500, true),
  ('5eed2000-0000-4000-8000-000000000004', '5eed1000-0000-4000-8000-000000000002', '5eed0000-0000-4000-8000-000000000002',
   'Roadside iftar for commuters on Murree Road', 'Food distribution',
   'Thousands of commuters are stuck in traffic on Murree Road at maghrib. Volunteers stand at Committee Chowk and Liaquat Bagh with iftar packs of dates, samosa, pakora and a juice box, handed through car and bus windows so nobody breaks their fast empty-handed.',
   'https://images.pexels.com/photos/36739323/pexels-photo-36739323/free-photo-of-delicious-traditional-pakoras-in-sunlight.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Committee Chowk, Murree Road, Rawalpindi', 'Rawalpindi', '2027-02-20', '17:15', '18:45',
   800, 0, 20, 'Samosas and pakoras, Dates, Juice boxes, Reflective vests for volunteers',
   'seed.organizer.2@ramadan-connect.invalid', 'public', 'Published', 240000, 33.61310, 73.06520, true),
  ('5eed2000-0000-4000-8000-000000000005', '5eed1000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000003',
   'Shaadi hall surplus rescue, Johar Town', 'Food rescue',
   'Wedding halls on Canal Road and in Johar Town throw away untouched trays every night. Our riders collect sealed surplus after 10 PM, check temperature and packaging, and redistribute it to night-shift workers and shelters within two hours. Donations pay for fuel, insulated boxes and food-safe containers.',
   'https://images.pexels.com/photos/6646884/pexels-photo-6646884.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Johar Town, Lahore', 'Lahore', '2027-02-18', '22:00', '23:59',
   1500, 420, 18, 'Insulated food boxes, Fuel for collection riders, Food-safe containers, Riders with motorbikes',
   'seed.organizer.3@ramadan-connect.invalid', 'public', 'Published', 150000, 31.46970, 74.27280, true),
  ('5eed2000-0000-4000-8000-000000000006', '5eed1000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000003',
   'Eid clothes for children in the Walled City', 'Eid support',
   'A pop-up Eid bazaar inside Delhi Gate where 400 children choose their own new kurta, frock, shoes and chooriyan with a voucher, instead of receiving a bag. PKR 1,200 dresses one child head to toe. Parents shop with dignity, and volunteers help with sizes.',
   'https://images.pexels.com/photos/40679108/pexels-photo-40679108/free-photo-of-colorful-children-s-clothes-on-display-outdoors.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Delhi Gate, Walled City, Lahore', 'Lahore', '2027-03-06', '11:00', '17:00',
   0, 0, 14, 'New children''s clothes and shoes, Chooriyan and mehndi cones, Sizing volunteers',
   'seed.organizer.3@ramadan-connect.invalid', 'public', 'Published', 480000, 31.58260, 74.32290, true),
  ('5eed2000-0000-4000-8000-000000000007', '5eed1000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000003',
   'Iftar packs along the Ravi Road langar route', 'Food distribution',
   'From Bhati Gate to Ravi Road we hand out 2,000 iftar packs across the last ten nights, coordinating with existing langars so no corner is missed and no food is doubled. Each pack has dates, fruit, a chicken roll and water.',
   'https://images.pexels.com/photos/6646923/pexels-photo-6646923.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Bhati Gate to Ravi Road, Lahore', 'Lahore', '2027-02-25', '17:30', '19:00',
   2000, 0, 30, 'Chicken rolls, Dates and fruit, Water bottles, Distribution volunteers',
   'seed.organizer.3@ramadan-connect.invalid', 'public', 'Published', 500000, 31.57940, 74.30460, true),
  ('5eed2000-0000-4000-8000-000000000008', '5eed1000-0000-4000-8000-000000000004', '5eed0000-0000-4000-8000-000000000004',
   'Ration kits for Korangi households', 'Ration',
   'Factory closures have left many Korangi families without steady wages. We are assembling 360 ration kits worth PKR 2,500 each, with flour, rice, lentils, oil, sugar, tea, dates and soap, and delivering them door to door through local women volunteers.',
   'https://images.pexels.com/photos/7156155/pexels-photo-7156155.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Korangi Sector 5, Karachi', 'Karachi', '2027-02-07', '09:00', '13:00',
   0, 0, 20, 'Flour and rice, Lentils and cooking oil, Sugar tea and dates, Soap and hygiene items',
   'seed.organizer.4@ramadan-connect.invalid', 'public', 'Published', 900000, 24.82700, 67.12500, true),
  ('5eed2000-0000-4000-8000-000000000009', '5eed1000-0000-4000-8000-000000000004', '5eed0000-0000-4000-8000-000000000004',
   'Bakery surplus bread run, Saddar to Lyari', 'Food rescue',
   'Twelve bakeries in Saddar give us their unsold naan, bun and rusk at closing time. Volunteers collect between 9 and 11 PM and drop it at three community kitchens in Lyari, where it becomes the next day''s sehri.',
   'https://images.pexels.com/photos/36463735/pexels-photo-36463735/free-photo-of-street-baker-selling-fresh-bread-outdoors.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Saddar to Lyari, Karachi', 'Karachi', '2027-02-14', '21:00', '23:00',
   900, 260, 10, 'Bread crates, Rickshaw fuel, Collection volunteers',
   'seed.organizer.4@ramadan-connect.invalid', 'public', 'Published', 90000, 24.86070, 67.01040, true),
  ('5eed2000-0000-4000-8000-000000000010', '5eed1000-0000-4000-8000-000000000004', '5eed0000-0000-4000-8000-000000000004',
   'Iftar for fishing families at Ibrahim Hyderi', 'Iftar',
   'Fishing families at Ibrahim Hyderi lose income through the winter season. We set up a community iftar by the jetty with biryani, dates and sherbet for 1,000 people across four evenings, cooked by local women''s groups who are paid for their work.',
   'https://images.pexels.com/photos/20475775/pexels-photo-20475775/free-photo-of-food-and-drinks-served-on-ramadan.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Ibrahim Hyderi, Karachi', 'Karachi', '2027-02-22', '17:45', '19:30',
   1000, 0, 22, 'Rice and meat for biryani, Dates and sherbet, Mats and serving trays, Serving volunteers',
   'seed.organizer.4@ramadan-connect.invalid', 'public', 'Published', 320000, 24.81800, 67.14900, true),
  ('5eed2000-0000-4000-8000-000000000011', '5eed1000-0000-4000-8000-000000000005', '5eed0000-0000-4000-8000-000000000005',
   'Eid gift packs and Eid meal, Multan', 'Eid support',
   'On chand raat we deliver 400 Eid packs with sewaiyan, sugar, milk powder, mehndi and Eidi envelopes to widows and elderly people living alone, then host an Eid-day meal so nobody spends Eid by themselves.',
   'https://images.pexels.com/photos/9127579/pexels-photo-9127579.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'Hussain Agahi, Multan', 'Other', '2027-03-09', '15:00', '19:00',
   400, 0, 12, 'Sewaiyan and sugar, Milk powder, Mehndi, Eidi envelopes',
   'seed.organizer.5@ramadan-connect.invalid', 'public', 'Published', 280000, 30.19840, 71.46870, true),
  ('5eed2000-0000-4000-8000-000000000012', '5eed1000-0000-4000-8000-000000000006', '5eed0000-0000-4000-8000-000000000006',
   'Iftar for hostel students in University Town', 'Iftar',
   'Students who stay in Peshawar hostels through Ramadan often break their fast with a packet of biscuits. Our student volunteers cook chapli kabab, chana and rice in a shared kitchen and serve 700 iftars over the month in University Town.',
   'https://images.pexels.com/photos/14883758/pexels-photo-14883758.jpeg?auto=compress&cs=tinysrgb&w=1400',
   'University Town, Peshawar', 'Other', '2027-02-17', '17:40', '19:30',
   700, 0, 16, 'Mince for chapli kabab, Chana and rice, Cooking gas cylinders, Kitchen volunteers',
   'seed.organizer.6@ramadan-connect.invalid', 'public', 'Published', 210000, 34.00260, 71.48590, true)
on conflict (id) do update set
  title = excluded.title, category = excluded.category, description = excluded.description,
  cover_image_url = excluded.cover_image_url, location = excluded.location, city = excluded.city,
  event_date = excluded.event_date, start_time = excluded.start_time, end_time = excluded.end_time,
  meal_target = excluded.meal_target, confirmed_meals_distributed = excluded.confirmed_meals_distributed,
  required_volunteers = excluded.required_volunteers, required_resources = excluded.required_resources,
  contact_details = excluded.contact_details, visibility = 'public', status = 'Published',
  funding_target_pkr = excluded.funding_target_pkr, latitude = excluded.latitude,
  longitude = excluded.longitude, is_sample = true, updated_at = now();

-- 4. Volunteer shifts (times are Pakistan Standard Time) ------------------------------
insert into public.volunteer_opportunities (id, campaign_id, organization_id, title, description, slots, status, starts_at, ends_at)
select o.id::uuid, o.campaign_id::uuid, c.organization_id, o.title, o.description, o.slots, 'open',
       ((c.event_date + o.start_offset_days)::timestamp + o.start_time::time) at time zone 'Asia/Karachi',
       ((c.event_date + o.start_offset_days)::timestamp + o.end_time::time) at time zone 'Asia/Karachi'
from (values
  ('5eed3000-0000-4000-8000-000000000101', '5eed2000-0000-4000-8000-000000000001', 'Cooking and plating', 'Help the cooks prepare pulao and pakoras and plate 120 iftars.', 10, 0, '14:30', '17:00'),
  ('5eed3000-0000-4000-8000-000000000102', '5eed2000-0000-4000-8000-000000000001', 'Serving and clean-up', 'Seat guests, serve plates at maghrib and clear the dastarkhwan afterwards.', 14, 0, '17:15', '19:45'),
  ('5eed3000-0000-4000-8000-000000000201', '5eed2000-0000-4000-8000-000000000002', 'Night packing crew', 'Pack sehri boxes in our G-8 kitchen.', 6, 0, '01:30', '03:00'),
  ('5eed3000-0000-4000-8000-000000000202', '5eed2000-0000-4000-8000-000000000002', 'Hospital handout', 'Hand out boxes to attendants at the PIMS waiting area.', 6, 0, '03:00', '05:00'),
  ('5eed3000-0000-4000-8000-000000000301', '5eed2000-0000-4000-8000-000000000003', 'Ration pack assembly', 'Weigh and pack atta, rice and daal into family packs.', 10, -1, '10:00', '15:00'),
  ('5eed3000-0000-4000-8000-000000000302', '5eed2000-0000-4000-8000-000000000003', 'Token desk and handover', 'Check tokens and hand packs to families privately.', 6, 0, '10:00', '14:00'),
  ('5eed3000-0000-4000-8000-000000000401', '5eed2000-0000-4000-8000-000000000004', 'Pack assembly', 'Pack dates, samosas and juice into iftar packs.', 8, 0, '15:00', '17:00'),
  ('5eed3000-0000-4000-8000-000000000402', '5eed2000-0000-4000-8000-000000000004', 'Roadside handout', 'Hand packs to commuters at Committee Chowk. Reflective vest provided.', 12, 0, '17:15', '18:45'),
  ('5eed3000-0000-4000-8000-000000000501', '5eed2000-0000-4000-8000-000000000005', 'Collection rider', 'Collect sealed surplus from partner halls on your motorbike.', 10, 0, '22:00', '23:59'),
  ('5eed3000-0000-4000-8000-000000000502', '5eed2000-0000-4000-8000-000000000005', 'Sorting and food-safety check', 'Check temperature and packaging, repack into portions.', 8, 0, '22:30', '23:59'),
  ('5eed3000-0000-4000-8000-000000000601', '5eed2000-0000-4000-8000-000000000006', 'Bazaar sizing helpers', 'Help children find the right size and try on outfits.', 8, 0, '11:00', '14:00'),
  ('5eed3000-0000-4000-8000-000000000602', '5eed2000-0000-4000-8000-000000000006', 'Stock and voucher desk', 'Restock racks and redeem family vouchers.', 6, 0, '14:00', '17:00'),
  ('5eed3000-0000-4000-8000-000000000701', '5eed2000-0000-4000-8000-000000000007', 'Pack line', 'Assemble iftar packs at the Bhati Gate depot.', 12, 0, '14:30', '17:00'),
  ('5eed3000-0000-4000-8000-000000000702', '5eed2000-0000-4000-8000-000000000007', 'Route distribution', 'Walk the route with a team lead and hand out packs.', 18, 0, '17:15', '19:00'),
  ('5eed3000-0000-4000-8000-000000000801', '5eed2000-0000-4000-8000-000000000008', 'Kit assembly', 'Pack ration kits at the Korangi community hall.', 12, -1, '10:00', '15:00'),
  ('5eed3000-0000-4000-8000-000000000802', '5eed2000-0000-4000-8000-000000000008', 'Door-to-door delivery', 'Deliver kits with a local women volunteer team.', 8, 0, '09:00', '13:00'),
  ('5eed3000-0000-4000-8000-000000000901', '5eed2000-0000-4000-8000-000000000009', 'Bakery collection', 'Collect bread crates from Saddar bakeries by rickshaw.', 6, 0, '21:00', '22:30'),
  ('5eed3000-0000-4000-8000-000000000902', '5eed2000-0000-4000-8000-000000000009', 'Kitchen drop-off', 'Unload and log bread at Lyari community kitchens.', 4, 0, '22:00', '23:00'),
  ('5eed3000-0000-4000-8000-000000001001', '5eed2000-0000-4000-8000-000000000010', 'Setup by the jetty', 'Lay mats, set up the serving line and water station.', 10, 0, '15:30', '17:30'),
  ('5eed3000-0000-4000-8000-000000001002', '5eed2000-0000-4000-8000-000000000010', 'Serving team', 'Serve biryani and sherbet at maghrib.', 12, 0, '17:30', '19:30'),
  ('5eed3000-0000-4000-8000-000000001101', '5eed2000-0000-4000-8000-000000000011', 'Chand raat delivery', 'Deliver Eid packs with a team lead to homes in Hussain Agahi.', 8, 0, '15:00', '19:00'),
  ('5eed3000-0000-4000-8000-000000001102', '5eed2000-0000-4000-8000-000000000011', 'Eid-day meal hosts', 'Welcome guests and serve the Eid-day meal.', 4, 1, '12:00', '15:00'),
  ('5eed3000-0000-4000-8000-000000001201', '5eed2000-0000-4000-8000-000000000012', 'Kitchen crew', 'Shape chapli kababs and cook chana and rice.', 8, 0, '14:00', '17:30'),
  ('5eed3000-0000-4000-8000-000000001202', '5eed2000-0000-4000-8000-000000000012', 'Hostel serving', 'Serve iftar in the common room and clean up.', 8, 0, '17:30', '19:30')
) as o(id, campaign_id, title, description, slots, start_offset_days, start_time, end_time)
join public.campaigns c on c.id = o.campaign_id::uuid
on conflict (id) do update set
  title = excluded.title, description = excluded.description, slots = excluded.slots,
  status = 'open', starts_at = excluded.starts_at, ends_at = excluded.ends_at;

-- 5. Organizer updates -------------------------------------------------------------
insert into public.campaign_updates (id, campaign_id, author_id, title, message, created_at)
select u.id::uuid, u.campaign_id::uuid, c.owner_id, u.title, u.message, now() - (u.days_ago || ' days')::interval
from (values
  ('5eed4000-0000-4000-8000-000000000101', '5eed2000-0000-4000-8000-000000000001', 'Venue confirmed with the markaz traders', 'The G-9 traders'' association has given us the lane beside the fruit market for all ten evenings. Tents and lights are booked.', 6),
  ('5eed4000-0000-4000-8000-000000000102', '5eed2000-0000-4000-8000-000000000001', 'Dates order placed', 'We have ordered 180 kg of dates from a Khajoor Market wholesaler at cost price, thanks to early donations.', 2),
  ('5eed4000-0000-4000-8000-000000000201', '5eed2000-0000-4000-8000-000000000002', 'Hospital administration on board', 'PIMS has approved a handout point at the attendants'' waiting area, away from the wards.', 4),
  ('5eed4000-0000-4000-8000-000000000301', '5eed2000-0000-4000-8000-000000000003', '180 families referred so far', 'Mohalla committees in Dhok Hassu and Dhok Kala Khan have referred 180 households. Tokens go out next week.', 5),
  ('5eed4000-0000-4000-8000-000000000302', '5eed2000-0000-4000-8000-000000000003', 'Wholesale atta locked in', 'A Raja Bazaar flour mill has agreed a fixed price for 3,000 kg of atta through Ramadan.', 1),
  ('5eed4000-0000-4000-8000-000000000401', '5eed2000-0000-4000-8000-000000000004', 'Traffic police coordination', 'Rawalpindi traffic wardens will help volunteers stay safe at the chowk during handout.', 3),
  ('5eed4000-0000-4000-8000-000000000501', '5eed2000-0000-4000-8000-000000000005', 'Pilot nights rescued 420 meals', 'In two pilot nights with three halls we rescued 420 meals. Seven more halls have signed up for Ramadan.', 3),
  ('5eed4000-0000-4000-8000-000000000502', '5eed2000-0000-4000-8000-000000000005', 'New insulated boxes', 'Your donations bought 12 insulated delivery boxes, so food stays hot for the two-hour window.', 1),
  ('5eed4000-0000-4000-8000-000000000601', '5eed2000-0000-4000-8000-000000000006', 'Vouchers printed', '400 family vouchers are printed. Local schools are helping us reach families quietly.', 2),
  ('5eed4000-0000-4000-8000-000000000701', '5eed2000-0000-4000-8000-000000000007', 'Langar map finished', 'We mapped 14 existing langars along the route so our packs fill the gaps between them.', 4),
  ('5eed4000-0000-4000-8000-000000000801', '5eed2000-0000-4000-8000-000000000008', 'First 120 kits funded', 'Thanks to early supporters the first 120 kits are funded. Packing starts a day before distribution.', 2),
  ('5eed4000-0000-4000-8000-000000000901', '5eed2000-0000-4000-8000-000000000009', 'Twelve bakeries signed up', 'Bakeries on Abdullah Haroon Road and Empress Market have joined. We collected 260 meals'' worth of bread in trial runs.', 5),
  ('5eed4000-0000-4000-8000-000000001001', '5eed2000-0000-4000-8000-000000000010', 'Cooks from the community', 'Six women from the Ibrahim Hyderi cooperative will cook and be paid a daily wage.', 3),
  ('5eed4000-0000-4000-8000-000000001101', '5eed2000-0000-4000-8000-000000000011', 'Elderly households listed', 'Neighbourhood mosques shared a list of 260 elderly people living alone. We are visiting each one before Eid.', 2),
  ('5eed4000-0000-4000-8000-000000001201', '5eed2000-0000-4000-8000-000000000012', 'Kitchen space secured', 'A hostel warden has lent us the common kitchen for the month. Gas cylinders are the next big need.', 3)
) as u(id, campaign_id, title, message, days_ago)
join public.campaigns c on c.id = u.campaign_id::uuid
on conflict (id) do update set title = excluded.title, message = excluded.message;

-- 6. Sample donations (refreshed on every run) ---------------------------------------
delete from public.donations
 where donor_user_id in (select id from seed_accounts where kind = 'donor')
   and campaign_id::text like '5eed2000-%';

with targets(campaign_id, share, gifts) as (values
  ('5eed2000-0000-4000-8000-000000000001', 0.68, 18),
  ('5eed2000-0000-4000-8000-000000000002', 0.41, 11),
  ('5eed2000-0000-4000-8000-000000000003', 0.83, 24),
  ('5eed2000-0000-4000-8000-000000000004', 0.36, 10),
  ('5eed2000-0000-4000-8000-000000000005', 0.74, 14),
  ('5eed2000-0000-4000-8000-000000000006', 0.52, 16),
  ('5eed2000-0000-4000-8000-000000000007', 0.29, 12),
  ('5eed2000-0000-4000-8000-000000000008', 0.61, 22),
  ('5eed2000-0000-4000-8000-000000000009', 0.88, 9),
  ('5eed2000-0000-4000-8000-000000000010', 0.47, 13),
  ('5eed2000-0000-4000-8000-000000000011', 0.33, 8),
  ('5eed2000-0000-4000-8000-000000000012', 0.58, 11)
), donors as (
  select id, full_name, row_number() over (order by id) - 1 as idx
  from seed_accounts where kind = 'donor'
), messages(idx, body) as (values
  (0, 'Ramadan Mubarak. For the iftar table.'),
  (1, 'In memory of my grandmother, who always fed the neighbourhood.'),
  (2, null), (3, 'Shukriya to every volunteer.'), (4, null),
  (5, 'From our office team in Blue Area.'), (6, null), (7, 'May it be accepted.')
), gifts as (
  select t.campaign_id::uuid as campaign_id, c.organization_id, g as n,
         -- weights between 0.4 and 1.6 so amounts look natural but sum near the share
         (0.4 + ((abs(hashtext(t.campaign_id || g)) % 120) / 100.0)) as weight,
         t.share * c.funding_target_pkr as goal, t.gifts
  from targets t
  join public.campaigns c on c.id = t.campaign_id::uuid
  cross join generate_series(1, t.gifts) as g
), scaled as (
  select *, sum(weight) over (partition by campaign_id) as weight_total from gifts
)
insert into public.donations (
  donor_user_id, campaign_id, organization_id, amount_pkr, status, payment_method,
  is_anonymous, donor_message, donor_display_name, payment_last4, created_at, updated_at
)
select d.id, s.campaign_id, s.organization_id,
       greatest(500, round(s.goal * s.weight / s.weight_total / 500) * 500),
       'received',
       (array['jazzcash', 'easypaisa', 'card', 'bank_transfer'])[1 + (s.n % 4)],
       (s.n % 4 = 0),
       case when s.n % 3 = 0 then m.body else null end,
       case when s.n % 4 = 0 then null
            else split_part(d.full_name, ' ', 1) || ' ' || left(split_part(d.full_name, ' ', 2), 1) || '.' end,
       case when s.n % 4 = 3 then lpad(((abs(hashtext(s.campaign_id::text || s.n)) % 9000) + 1000)::text, 4, '0') else null end,
       now() - ((s.gifts - s.n) * interval '9 hours') - interval '20 minutes',
       now()
from scaled s
join donors d on d.idx = (s.n + abs(hashtext(s.campaign_id::text)) ) % 8
left join messages m on m.idx = s.n % 8;

-- 7. Sample volunteer sign-ups so shifts show realistic fill levels -------------------
delete from public.volunteer_applications
 where applicant_user_id in (select id from seed_accounts where kind = 'donor')
   and opportunity_id::text like '5eed3000-%';

insert into public.volunteer_applications (opportunity_id, applicant_user_id, status, application_note)
select o.id, d.id, case when d.idx % 3 = 0 then 'confirmed' else 'submitted' end, null
from public.volunteer_opportunities o
join (
  select id, row_number() over (order by id) - 1 as idx
  from seed_accounts where kind in ('donor', 'volunteer')
) d
  on d.idx < least(o.slots - 1, 2 + abs(hashtext(o.id::text)) % 5)
where o.id::text like '5eed3000-%';

delete from public.volunteer_applications
 where applicant_user_id = '5eed0000-0000-4000-8000-000000000201'
   and opportunity_id::text like '5eed3000-%';

insert into public.volunteer_applications (opportunity_id, applicant_user_id, status, application_note)
select o.id, '5eed0000-0000-4000-8000-000000000201', 'confirmed', 'Seeded upcoming shift for dashboard demonstration.'
from public.volunteer_opportunities o
join public.volunteer_opportunity_availability a on a.opportunity_id = o.id and a.remaining > 0
where o.id::text like '5eed3000-%'
order by o.starts_at
limit 1;

delete from public.saved_campaigns
 where user_id = '5eed0000-0000-4000-8000-000000000101';

insert into public.saved_campaigns (user_id, campaign_id)
values
  ('5eed0000-0000-4000-8000-000000000101', '5eed2000-0000-4000-8000-000000000001'),
  ('5eed0000-0000-4000-8000-000000000101', '5eed2000-0000-4000-8000-000000000003')
on conflict (user_id, campaign_id) do nothing;

alter table public.volunteer_applications enable trigger validate_volunteer_application;
alter table public.profiles enable trigger protect_profile_authority_fields;
alter table public.campaigns enable trigger protect_campaign_authority_fields;
alter table public.campaigns enable trigger validate_campaign_insert;
alter table public.organizations enable trigger validate_organization_insert;

commit;

select 'SAMPLE DATA LOADED' as result,
       (select count(*) from public.campaigns where is_sample) as sample_campaigns,
       (select count(*) from public.volunteer_opportunities where id::text like '5eed3000-%') as shifts,
       (select count(*) from public.donations where campaign_id::text like '5eed2000-%') as donations;
