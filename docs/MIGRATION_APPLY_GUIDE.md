# Migration review and apply guide: `20261214090000_qa_security_and_food_rescue.sql`

**Status: NOT applied to the live Supabase project.** It has only been run against an isolated, in-memory Postgres (PGlite). See the test results below.

The frontend already ships code that depends on this migration. Until the migration is applied, those features fail safely:
- The Food Rescue publish, claim and decide actions show a "Food rescue listings are not enabled yet" notice instead of erroring.
- Admin "Resolve report" keeps failing with the pre-existing live bug (`column reference "status" is ambiguous`).

## What it changes

| # | Area | Change | Why |
|---|------|--------|-----|
| 1 | `protect_campaign_authority_fields` | Organizers cannot change `is_sample`. Campaign content (title, description, location, date/time, targets, pin, visibility…) is locked once status leaves Draft or Rejected. Progress and status transitions are still allowed. | Before this, an organizer could edit an approved, public campaign without re-moderation. |
| 2 | `guard_volunteer_application_update` (new trigger) | Only the campaign manager can confirm or reject. Applicants can only withdraw, and can edit their note only while the application is `submitted`. | Before this, volunteers could confirm themselves. |
| 3 | `validate_volunteer_application` | Forces applicant = `auth.uid()` and status = `submitted` on insert. Locks the shift row to prevent overbooking races. | Before this, an insert with `status='confirmed'` was accepted. |
| 4 | `guard_in_kind_update` (new trigger) | Contributors cannot change coordination status. They can only cancel while it is `submitted`. | Prevents self-approving in-kind offers. |
| 5 | Food rescue | Adds `latitude`, `longitude`, `food_type` and `city` to `food_rescue_listings`, plus a validation trigger: organizer-only, deadline in the future and within 72 hours, pin required. Public policy: only `open` listings that have not expired. Anonymous reads exclude `publisher_user_id`. Direct writes to claims are revoked, and claims go through RPCs `claim_food_rescue_listing` and `decide_food_rescue_claim`. | Minimal, safe Food Rescue module. |
| 6 | Reports | Fixes the ambiguous-column bug in `resolve_content_report`. A new `normalize_new_report` trigger forces reporter = `auth.uid()` and status = `open` for non-admins. | Admins currently cannot resolve reports on live, and reporters could pre-dismiss their own report. |

The migration is idempotent: it uses `create or replace`, `if not exists` and `drop ... if exists` before create. It deletes no data and drops no tables or columns.

## Isolated test results (PGlite, not the live database)

```
npm run test:db      ->  56 passed, 0 failed
```

The harness applies every migration in `supabase/migrations` in order, then re-applies this one to prove it is idempotent. It then exercises RLS as `anon`, organizer, volunteer, donor and admin.

A baseline run *without* this migration reproduced every loophole listed in the table above.

## How to apply (teammate with project access)

1. **Back up first.** In Supabase, go to Database → Backups, or run `pg_dump` of the `public` schema.
2. Open the Supabase Dashboard → SQL Editor → New query.
3. Paste the whole file `supabase/migrations/20261214090000_qa_security_and_food_rescue.sql` and run it. It runs as a single script. If any statement errors, stop and send the error text.
4. Verify:
   ```sql
   select column_name from information_schema.columns
    where table_name = 'food_rescue_listings' and column_name in ('latitude','longitude','food_type','city');
   select proname from pg_proc
    where proname in ('claim_food_rescue_listing','decide_food_rescue_claim','resolve_content_report');
   select tgname from pg_trigger
    where tgname like 'guard_%' or tgname like '%normalize_new_report%' or tgname like '%validate_food_rescue%';
   ```
5. Then, from a dev machine, run the live E2E suite: `npx playwright test e2e/reports.spec.ts e2e/organizer.spec.ts`. The admin "resolve report" test should then pass instead of skipping.

If you use the Supabase CLI instead, `supabase db push` applies it. Check `supabase migration list` first, so you do not re-push older migrations.

## Rollback

The safest rollback is restoring the backup from step 1. The added columns are nullable and unused by older code, so leaving them in place is harmless.
