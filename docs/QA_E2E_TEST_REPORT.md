# QA and end-to-end test report

Date: 14 Dec 2026 · Branch: `feature/qa-map-demo` · App under test: local dev server (`http://localhost:5000`) connected to the **live** Supabase project.

Every number below comes from a run that was actually executed. Two kinds of result are reported separately:

- **Isolated database tests.** In-memory Postgres (PGlite), with all migrations, *including* the new unapplied migration.
- **Live tests.** Playwright against the real Supabase project, which does *not* yet have the new migration.

## 1. Static checks

| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | Pass |
| Production build | `npm run build` | Pass. Only Vite's chunk-size advisory. |
| Dependency audit | `npm audit` | 0 vulnerabilities |
| Lint | — | No linter is configured in the repo |

## 2. Isolated database tests (PGlite, not live)

`npm run test:db` gave **56 passed, 0 failed**.

What it covers:
- Every migration applies in order, and the new one re-applies cleanly.
- Anonymous visitors see only public, published campaigns.
- Organizers cannot change content after submission, cannot change `is_sample`, and cannot moderate.
- Volunteers cannot insert or update themselves to `confirmed`. Duplicate and over-capacity applications are rejected.
- In-kind contributors cannot self-approve.
- Food rescue: deadline and pin validation, claim and decision RPCs, no direct claim writes, publisher id hidden from anonymous visitors, and an expired listing is hidden.
- Reports: the reporter cannot pre-resolve, and `resolve_content_report` works for admins.

A baseline run *without* the new migration reproduced six real loopholes:
- content edits after publish;
- edits while pending;
- `is_sample` change;
- volunteer insert as `confirmed`;
- volunteer self-confirm;
- reporter pre-dismissing a report.

It also showed that `resolve_content_report` is broken.

## 3. Live end-to-end tests (Playwright, live Supabase)

The suite has 39 tests in 9 files: 36 run in the desktop Chromium project and 3 in mobile (Pixel 7).

**Last full run: 31 passed, 6 skipped, 2 failed.**
- **The 2 failures** were the sign-up registration tests. They re-sent sign-up emails for accounts that already exist, and Supabase answered with its email rate limit (HTTP 429). The app showed the correct "Too many attempts" message. These are one-time setup tests and are now opt-in (`QA_RUN_SIGNUP=1`); the follow-up run shows them skipped.
- **A follow-up run of the read-only specs** (public, auth, API, organizer, admin, mobile, sign-up) gave 25 passed, 5 skipped.
- **A later repeat found a timing race** in the organizer "locked campaigns" test. It was fixed by waiting for the list to load, and then passed 3 out of 3 repeats of the organizer spec (9/9).

### Why the 6 tests are skipped

| Test | Reason |
|---|---|
| auth › volunteer cannot open organizer or admin areas | The volunteer test account has not confirmed its email yet. |
| API › volunteer cannot call admin RPCs | Same reason. |
| lifecycle › volunteer applies for the shift | Same reason. |
| lifecycle › donor pledges through the simulated checkout | The donor test account has not confirmed its email yet. |
| admin › rejecting a campaign requires a reason | Nothing was awaiting moderation at that moment. The reject-reason prompt is covered by code review only. |
| reports › admin resolves the report | Known live bug: `resolve_content_report` fails until the migration is applied. |

Login is not bypassed. Once the two inboxes are confirmed, these tests run with no code change.

### What passed on live

- **Public site:**
  - landing page, navigation and the food rescue CTA;
  - directory search, category filter and empty state;
  - map markers, legend and popup with "View details" and "Get directions";
  - the map filter keeps the map view;
  - denied geolocation is handled;
  - protected routes redirect to sign-in;
  - 404 and invalid campaign ids are handled.
- **Authentication:**
  - invalid credentials and empty-form validation;
  - admin sign-in, reload persistence and logout;
  - the organizer is blocked from the admin console.
- **Direct API authorization (RLS on live):**
  - anonymous visitors cannot read private tables, organization contacts or unpublished campaigns;
  - an organizer cannot call admin RPCs or grant roles, and sees only their own profile;
  - donations cannot be inserted directly.
- **Integrated lifecycle (serial):**
  1. The organizer creates a campaign with a map pin and a shift, sees the review step, and submits.
  2. The admin sees the full details and the map-pin link, and publishes.
  3. The audit log records it.
  4. A public visitor finds the campaign in the directory and on the map, with directions.
  5. The organizer updates progress to 25 and the detail page shows 25.
  6. The organizer posts an update and marks the campaign completed.
  7. The campaign leaves the public directory and map.
- **Organizer:**
  - every section loads;
  - live campaigns have no edit button;
  - the wizard rejects missing fields, past dates and a missing pin.
- **Admin:** every section loads and the statistics are numeric.
- **Reports:** a signed-in user can report a drive.
- **Mobile:**
  - the navigation menu works;
  - map markers and popups work;
  - the organizer dashboard and location picker are usable.

## 4. Bugs found and fixed during QA

| Bug | Fix |
|---|---|
| Map markers were invisible: the CSS class had no styles. | Category-coloured `.rc-map-marker` styles, a legend and fitBounds. |
| The campaign wizard's "Continue" on the last step submitted immediately and skipped the review. | Separate keyed Continue and Submit buttons. |
| "Mark active" removed a campaign from public view, because only `Published` is public. | Replaced with a single "Mark completed" action. Live campaigns are labelled "Live". |
| Organizers could edit an approved campaign without re-moderation. | UI lock, plus a service filter on `status in (Draft, Rejected)`, plus a DB trigger in the new migration. |
| Status and progress updates reported success even when RLS changed 0 rows. | They now check for a returned row and show an error. |
| Campaigns could be created with past dates. | Validation added. |
| Admins rejected campaigns with no reason. | A reason is now required. |
| The admin approval card hid the campaign details. | It now shows the description, location, targets, contact and map-pin link. |
| `resolve_content_report` fails on live ("status is ambiguous"). | Fixed in the migration. It is still broken on live until applied. |

## 5. Test data created on live

All test records are labelled `[QA TEST yyyymmddhhmm]` and owned by the organizer test account:
- two draft QA campaigns;
- one completed QA campaign per full lifecycle run, each with its shift and one update;
- one open QA report on the sample campaign "Iftar Dastarkhwan at G-9 Markaz";
- two unconfirmed test user accounts (volunteer and donor).

No real user, organization or campaign was modified.

## 6. How to run

```bash
npm run typecheck && npm run build
npm run test:db                     # isolated DB tests
npx playwright test                 # live E2E (needs .env.local and .env.test.local, both git-ignored)
QA_RUN_SIGNUP=1 npx playwright test e2e/signup.spec.ts   # one-time account registration only
```

Credentials are read only from `.env.test.local`. They are never written into tests, docs or reports.
