# Demo readiness: 14 Dec 2026

## Ready to demo now (verified on live Supabase)

1. A public visitor browses drives, searches and filters them, switches to the map view, sees colour-coded markers and the legend, opens a popup, and uses "Get directions".
2. An organizer signs in, creates a campaign with a map pin and a volunteer shift, checks the review step, and submits.
3. An admin sees the full details and the map-pin link, then publishes. The audit log records the action.
4. The campaign appears in the directory and on the map. The organizer updates progress, posts an update, and marks it completed. It then leaves the public listings.
5. Role guards: an organizer cannot open the admin console, and anonymous visitors are redirected to sign-in.
6. Mobile: the navigation, the map and the organizer location picker all work.
7. A signed-in user reports a drive.

## Demo only after an action

| Feature | Needed |
|---|---|
| Volunteer applies for a shift, and the organizer confirms | Confirm the volunteer test account's email |
| Donor checkout and receipt (simulated) | Confirm the donor test account's email |
| Food Rescue publish, claim and accept | Apply migration `20261214090000` (see `MIGRATION_APPLY_GUIDE.md`) |
| Admin resolves a report | Apply the same migration |

Before the migration is applied, the `/food-rescue` page still shows the food-rescue drives map and a clear "not enabled yet" notice for listings.

## Not built

- Beneficiary assistance requests.
- Processor flows.
- In-app notifications.
- Real payments. The checkout is labelled as a simulation.

## Demo tips

- Use `/initiatives?view=map` to open straight to the map.
- QA test records are prefixed `[QA TEST …]`. Use them, or create a fresh drive during the demo.
- Do not show `.env*` files or the Playwright `test-results/` folder on screen.
