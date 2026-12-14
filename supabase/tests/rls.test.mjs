// Run with `npm run test:db`. Isolated migration test: applies every migration to an in-memory Postgres (PGlite)
// with minimal Supabase auth/storage stubs, then exercises the new security rules.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../migrations");
const db = new PGlite();
let passed = 0, failed = 0;
const ok = (name) => { passed++; console.log("PASS", name); };
const bad = (name, detail) => { failed++; console.log("FAIL", name, "-", detail); };

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema auth; create schema storage;
  grant usage on schema public, auth, storage to anon, authenticated;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
`);

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  try { await db.exec(fs.readFileSync(path.join(dir, file), "utf8")); console.log("applied", file); }
  catch (error) { bad(`apply ${file}`, error.message); }
}
// Re-apply the new migration to prove it is idempotent.
try { await db.exec(fs.readFileSync(path.join(dir, "20261214090000_qa_security_and_food_rescue.sql"), "utf8")); ok("new migration is re-runnable"); }
catch (error) { bad("re-run new migration", error.message); }

const ids = {
  admin: "00000000-0000-4000-8000-0000000000a1", org: "00000000-0000-4000-8000-0000000000b1",
  vol: "00000000-0000-4000-8000-0000000000c1", vol2: "00000000-0000-4000-8000-0000000000c2",
};
await db.exec(`
  insert into auth.users (id, email, raw_user_meta_data) values
    ('${ids.admin}', 'a@x.test', '{"full_name":"Admin"}'),
    ('${ids.org}', 'o@x.test', '{"full_name":"Org","intended_activities":["organizer"]}'),
    ('${ids.vol}', 'v@x.test', '{"full_name":"Vol","intended_activities":["volunteer"]}'),
    ('${ids.vol2}', 'v2@x.test', '{"full_name":"Vol2","intended_activities":["volunteer"]}');
  insert into public.user_roles (user_id, role) values ('${ids.admin}', 'admin'), ('${ids.org}', 'organizer');
`);

async function as(uid, sql, params = []) {
  await db.exec(uid ? `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);` : `set role anon; select set_config('request.jwt.claim.sub', '', false);`);
  try { return await db.query(sql, params); } finally { await db.exec("reset role; select set_config('request.jwt.claim.sub', '', false);"); }
}
async function expectOk(name, uid, sql, params) {
  try { const r = await as(uid, sql, params); ok(name); return r; } catch (error) { bad(name, error.message); return null; }
}
async function expectFail(name, uid, sql, params, pattern) {
  try {
    const r = await as(uid, sql, params);
    if (/^\s*update/i.test(sql) && r.affectedRows === 0) { ok(`${name} (0 rows)`); return; }
    bad(name, "unexpectedly succeeded");
  } catch (error) {
    if (!pattern || pattern.test(error.message)) ok(`${name} → ${error.message.slice(0, 70)}`);
    else bad(name, `wrong error: ${error.message}`);
  }
}

// --- Campaign lifecycle -------------------------------------------------------
const orgRow = await expectOk("organizer creates organization", ids.org,
  `insert into public.organizations (owner_id, name, city, contact_email, description) values ($1, 'QA Org', 'Lahore', 'o@x.test', 'QA') returning id`, [ids.org]);
const orgId = orgRow.rows[0].id;
await as(null, "select 1"); // reset
await db.query(`insert into public.organization_members (organization_id, user_id, member_role, status) values ($1, $2, 'owner', 'active')`, [orgId, ids.org]).catch((e) => console.log("note: member insert", e.message));
const camp = await expectOk("organizer creates draft with coordinates", ids.org,
  `insert into public.campaigns (organization_id, owner_id, title, category, description, location, city, event_date, start_time, end_time, contact_details, latitude, longitude, meal_target)
   values ($1, $2, 'QA rescue', 'Food rescue', 'A description long enough for the check.', 'Johar Town', 'Lahore', current_date + 5, '18:00', '21:00', '0300', 31.47, 74.27, 100) returning id`, [orgId, ids.org]);
const campId = camp.rows[0].id;
await expectOk("draft content is editable", ids.org, `update public.campaigns set title = 'QA rescue edited' where id = $1`, [campId]);
await expectFail("organizer cannot self-publish", ids.org, `update public.campaigns set visibility = 'public' where id = $1`, [campId], /administrator/);
await expectOk("organizer submits for review", ids.org, `select public.submit_campaign_for_review($1)`, [campId]);
await expectFail("content locked while pending", ids.org, `update public.campaigns set title = 'sneaky' where id = $1`, [campId], /locked/);
await expectOk("admin publishes", ids.admin, `select public.moderate_campaign($1, 'Published', null)`, [campId]);
const anonSees = await as(null, `select id from public.campaigns where id = $1`, [campId]);
anonSees.rows.length === 1 ? ok("anon sees published campaign") : bad("anon sees published campaign", "not visible");
await expectFail("published content locked (title)", ids.org, `update public.campaigns set title = 'Bait and switch' where id = $1`, [campId], /locked/);
await expectFail("published content locked (map pin)", ids.org, `update public.campaigns set latitude = 0 where id = $1`, [campId], /locked/);
await expectFail("published visibility cannot be hidden by edit", ids.org, `update public.campaigns set visibility = 'private' where id = $1`, [campId], /locked/);
await expectOk("progress still updatable when live", ids.org, `update public.campaigns set confirmed_meals_distributed = 10 where id = $1`, [campId]);
await expectFail("is_sample flag protected", ids.org, `update public.campaigns set is_sample = true where id = $1`, [campId], /Sample/);

// --- Volunteers -----------------------------------------------------------------
const opp = await expectOk("organizer creates shift", ids.org,
  `insert into public.volunteer_opportunities (campaign_id, organization_id, title, description, slots, status) values ($1, $2, 'Riders', 'Pickups', 1, 'open') returning id`, [campId, orgId]);
const oppId = opp.rows[0].id;
await expectFail("volunteer cannot create shift on others' campaign", ids.vol,
  `insert into public.volunteer_opportunities (campaign_id, title, description, slots) values ($1, 'x', 'xyz', 5)`, [campId], /row-level security|permission/);
const app = await expectOk("volunteer applies", ids.vol, `insert into public.volunteer_applications (opportunity_id, applicant_user_id, status) values ($1, $2, 'confirmed') returning id, status`, [oppId, ids.vol]);
app.rows[0].status === "submitted" ? ok("insert forces status=submitted (no self-confirm on insert)") : bad("insert status forced", app.rows[0].status);
await expectFail("capacity enforced (slot full)", ids.vol2, `insert into public.volunteer_applications (opportunity_id, applicant_user_id) values ($1, $2)`, [oppId, ids.vol2], /full/);
await expectFail("cannot apply on behalf of someone else", ids.vol2, `insert into public.volunteer_applications (opportunity_id, applicant_user_id) values ($1, $2)`, [oppId, ids.vol], /signed-in|row-level/);
await expectFail("volunteer cannot self-confirm", ids.vol, `update public.volunteer_applications set status = 'confirmed' where id = $1`, [app.rows[0].id], /not allowed/);
await expectOk("organizer confirms application", ids.org, `update public.volunteer_applications set status = 'confirmed' where id = $1`, [app.rows[0].id]);
await expectOk("volunteer can withdraw", ids.vol, `update public.volunteer_applications set status = 'withdrawn' where id = $1`, [app.rows[0].id]);
await expectFail("withdrawn volunteer cannot re-confirm", ids.vol, `update public.volunteer_applications set status = 'confirmed' where id = $1`, [app.rows[0].id], /not allowed/);

// --- Lifecycle completion --------------------------------------------------------
await expectOk("Published -> Active", ids.org, `update public.campaigns set status = 'Active' where id = $1`, [campId]);
await expectOk("Active -> Completed", ids.org, `update public.campaigns set status = 'Completed' where id = $1`, [campId]);
await expectFail("Completed -> Published blocked", ids.org, `update public.campaigns set status = 'Published' where id = $1`, [campId], /Invalid/);

// --- Food rescue ------------------------------------------------------------------
const listing = await expectOk("organizer publishes surplus listing", ids.org,
  `insert into public.food_rescue_listings (organization_id, publisher_user_id, title, description, quantity, public_area, available_until, latitude, longitude, food_type, city)
   values ($1, $2, 'Biryani trays', 'Sealed trays', '40 boxes', 'Gate 2', now() + interval '3 hours', 31.5, 74.3, 'cooked_meals', 'Lahore') returning id`, [orgId, ids.org]);
const listingId = listing.rows[0].id;
await expectFail("listing deadline > 72h rejected", ids.org,
  `insert into public.food_rescue_listings (publisher_user_id, title, description, available_until, latitude, longitude) values ($1, 'x long', 'desc', now() + interval '100 hours', 31.5, 74.3)`, [ids.org], /72 hours/);
await expectFail("listing without map pin rejected", ids.org,
  `insert into public.food_rescue_listings (publisher_user_id, title, description, available_until) values ($1, 'no pin', 'desc', now() + interval '2 hours')`, [ids.org], /pickup point/);
await expectFail("non-organizer cannot publish listing", ids.vol,
  `insert into public.food_rescue_listings (publisher_user_id, title, description, available_until, latitude, longitude) values ($1, 'spam', 'desc', now() + interval '2 hours', 1, 1)`, [ids.vol], /organizers/);
const anonListing = await as(null, `select id, title, latitude from public.food_rescue_listings`);
anonListing.rows.length === 1 ? ok("anon sees open listing with coordinates") : bad("anon sees listing", JSON.stringify(anonListing.rows));
await expectFail("anon cannot read publisher_user_id", null, `select publisher_user_id from public.food_rescue_listings`, [], /permission denied/);
await expectFail("anon cannot claim", null, `select public.claim_food_rescue_listing($1, '0300')`, [listingId], /permission denied|Sign in/);
await expectFail("publisher cannot claim own listing", ids.org, `select public.claim_food_rescue_listing($1, '0300')`, [listingId], /own listing/);
const claim = await expectOk("volunteer requests pickup", ids.vol, `select public.claim_food_rescue_listing($1, '0300 1234567') as id`, [listingId]);
const claimId = claim.rows[0].id;
await expectFail("duplicate pickup request blocked", ids.vol, `select public.claim_food_rescue_listing($1, '0300')`, [listingId], /already/);
await expectFail("direct claim insert blocked", ids.vol2, `insert into public.food_rescue_claims (listing_id, claimant_user_id, status) values ($1, $2, 'accepted')`, [listingId, ids.vol2], /permission denied/);
await expectFail("claimant cannot self-accept (direct update)", ids.vol, `update public.food_rescue_claims set status = 'accepted' where id = $1`, [claimId], /permission denied/);
await expectFail("claimant cannot self-accept (rpc)", ids.vol, `select public.decide_food_rescue_claim($1, 'accepted')`, [claimId], /publisher/);
await expectFail("publisher cannot fake 'claimed' directly", ids.org, `update public.food_rescue_listings set status = 'claimed' where id = $1`, [listingId], /cancelled directly/);
const pubView = await expectOk("publisher sees claim contact", ids.org, `select private_contact from public.food_rescue_claims where id = $1`, [claimId]);
pubView.rows[0]?.private_contact ? ok("claim contact visible to publisher") : bad("claim contact visible", "missing");
const otherView = await as(ids.vol2, `select id from public.food_rescue_claims`);
otherView.rows.length === 0 ? ok("other users cannot see claims") : bad("claims isolation", "leak");
await expectOk("publisher accepts pickup", ids.org, `select public.decide_food_rescue_claim($1, 'accepted')`, [claimId]);
const afterAccept = await as(null, `select id from public.food_rescue_listings where id = $1`, [listingId]);
afterAccept.rows.length === 0 ? ok("claimed listing leaves public map") : bad("claimed hidden", "still public");
await expectOk("publisher marks collected", ids.org, `select public.decide_food_rescue_claim($1, 'completed')`, [claimId]);
await expectFail("cannot withdraw a completed pickup", ids.vol, `select public.decide_food_rescue_claim($1, 'withdrawn')`, [claimId], /cannot be withdrawn/);
await db.exec(`update public.food_rescue_listings set available_until = now() - interval '1 minute' where id = '${listingId}'`).catch(() => {});

// Expired listings are not public even if still 'open'
const exp = await expectOk("organizer publishes second listing", ids.org,
  `insert into public.food_rescue_listings (publisher_user_id, title, description, available_until, latitude, longitude) values ($1, 'Bread', 'Day-old naan', now() + interval '1 hour', 31.5, 74.3) returning id`, [ids.org]);
await db.query(`alter table public.food_rescue_listings disable trigger validate_food_rescue_listing`);
await db.query(`update public.food_rescue_listings set available_until = now() - interval '5 minutes' where id = $1`, [exp.rows[0].id]);
await db.query(`alter table public.food_rescue_listings enable trigger validate_food_rescue_listing`);
const expAnon = await as(null, `select id from public.food_rescue_listings where id = $1`, [exp.rows[0].id]);
expAnon.rows.length === 0 ? ok("expired open listing hidden from public") : bad("expired hidden", "visible");
await expectFail("expired listing cannot be claimed", ids.vol, `select public.claim_food_rescue_listing($1, '0300')`, [exp.rows[0].id], /no longer available/);

// --- Reports ------------------------------------------------------------------------
await expectOk("user files a report (no RETURNING: reporters cannot read reports)", ids.vol,
  `insert into public.reported_content (reporter_id, record_type, record_id, reason, status) values ($1, 'campaign', $2, 'QA concern', 'dismissed')`, [ids.vol, campId]);
const report = await db.query(`select id, status from public.reported_content where reason = 'QA concern'`);
report.rows[0]?.status === "open" ? ok("reporter cannot pre-dismiss a report") : bad("report status forced", report.rows[0]?.status);
await expectFail("non-admin cannot resolve reports", ids.org, `select public.resolve_content_report($1, 'nope', 'resolved')`, [report.rows[0].id], /Administrator|permission/i);
await expectOk("admin resolves report", ids.admin, `select public.resolve_content_report($1, 'Reviewed by QA', 'resolved')`, [report.rows[0].id]);
const resolved = await db.query(`select status from public.reported_content where id = $1`, [report.rows[0].id]);
resolved.rows[0].status === "resolved" ? ok("report status is resolved") : bad("report resolved", resolved.rows[0].status);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
