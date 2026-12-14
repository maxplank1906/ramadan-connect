# Security review: Dec 2026 QA pass

Scope: frontend (`src/`), Supabase migrations and RLS, and the new Food Rescue module. Method: code review, live API probes with the public publishable key and test accounts, and isolated database tests. Nothing was disabled to make testing easier.

## Findings

| # | Severity | Finding | Status |
|---|---|---|---|
| S1 | High | Volunteers could set their own application to `confirmed`, on insert or update. | Fixed in migration `20261214090000`. Proven in the isolated DB. **Not yet live.** |
| S2 | High | Organizers could edit the content of an approved, public campaign without re-moderation. They could also flip `is_sample`. | Fixed in three places: UI, service query filter (already live in this build), and a DB trigger in the migration (**not yet live**). |
| S3 | Medium | In-kind contributors could change coordination status (self-approve). | Fixed in the migration. **Not yet live.** |
| S4 | Medium | Reporters could file a report already marked `dismissed` or `resolved`, which hides it from moderators. | Fixed in the migration (`normalize_new_report`). **Not yet live.** |
| S5 | Medium (availability) | `resolve_content_report` fails on every call, so admins cannot close reports. | Fixed in the migration. **Not yet live.** |
| S6 | Medium | A volunteer shift's capacity check could be raced by concurrent applications. | Row lock added in the migration. **Not yet live.** |
| S7 | Low | Food rescue listings are designed so the publisher's user id is hidden from anonymous visitors, and expired listings are hidden. | Built into the new module and migration. |

## Verified on live (no change needed)

These were checked by the `authorization-api.spec.ts` tests, which passed:
- Anonymous clients cannot read private tables, organization contact details or unpublished campaigns.
- Organizers cannot call admin moderation RPCs or grant roles, and see only their own profile row.
- Donations cannot be inserted directly; only the validated checkout RPC can create them.
- The frontend uses only the publishable (`sb_publishable_`) key. No service-role key appears in the code or the bundle.
- Admin and organizer routes are guarded in the UI and enforced by RLS on the server.

## Secrets hygiene

- `.env.local` and `.env.test.local` are git-ignored by `.env.*`. So are `test-results/`, `playwright-report/`, `e2e/.auth/` and `.qa-local/`.
- A scan of every changed or new file found no keys, tokens, passwords or account emails.
- Test scripts read credentials only from the environment.

## Residual risks and recommendations

1. **Apply migration `20261214090000`** after review. S1 to S6 remain exploitable on live until then. See `docs/MIGRATION_APPLY_GUIDE.md`.
2. The checkout is a simulation. Card numbers never leave the browser and only the last four digits are stored. Before handling real money, integrate a real payment gateway with server-side verification.
3. Supabase's built-in email sender is heavily rate-limited. Configure a custom SMTP provider before launch.
4. Add server-side rate limiting for reports and food-rescue claims, for example with an edge function or a per-user count check.
5. Map tiles come from the public OpenStreetMap server. For production traffic, use a tile provider with an API key, per OSM's usage policy.
