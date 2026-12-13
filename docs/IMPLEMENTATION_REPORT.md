# Implementation report: QA and map pass (Dec 2026)

Branch `feature/qa-map-demo`. Nothing has been pushed or merged.

## Interactive maps

New files:
- `src/features/map/mapCategories.ts`
- `src/features/map/MapHelpers.tsx`
- `src/features/map/LocationPicker.tsx`

Rewritten: `src/features/initiatives/components/CampaignMap.tsx`.

What the maps now do:
- **Category markers.** Each category has its own colour: Iftar, Sehri, Food distribution, Ration, Eid support and Food rescue. Surplus-food listings get a separate red marker.
- **Legend and an unmapped note.** A legend explains the colours. A note counts the drives that have no pin.
- **fitBounds.** The map zooms to fit all visible markers.
- **My location.** A "My location" button handles denied or unavailable permission gracefully.
- **Popups.** Each popup shows the category, status, organizer, location, date and time, and meals. It links to "View details" and to Google Maps "Get directions".
- **Organizer location picker.** It sits in step 2 of the campaign wizard. The organizer can click to place the pin, drag it, use their current location, jump to the city, or type the coordinates with validation. A pin is required before submitting. Nothing is assigned automatically.
- **Directory map view.** The view is kept in the URL (`/initiatives?view=map`), so it survives filters and reloads.
- **Campaign detail page.** It now has a "Get directions" link.

## Food Rescue module

New files:
- `src/features/foodRescue/*`
- `src/services/foodRescueService.ts`

Route: `/food-rescue`. It is linked from the navigation, the footer and the home page CTA.

- **Public page.** A food-safety notice, a map of food-rescue drives and open surplus listings, listing cards with a pickup request form, and the visitor's own pickup requests (which they can withdraw).
- **Organizer "Food Rescue" tab.** The organizer publishes a surplus listing: food type, quantity, a deadline of at most 72 hours, a public pickup point with a map pin, and a safety confirmation. They can then accept, decline or mark claims as collected, and cancel listings.
- **Requires migration `20261214090000`.** Until it is applied, the UI shows a clear "not enabled yet" notice instead of failing.

## Campaign lifecycle fixes

Files: `campaignMutationService.ts`, `OrganizerDashboardPage.tsx`, `StepWizard.tsx`.

- **Wizard review step.** The wizard no longer skips the review step. Continue and Submit are now separate buttons.
- **Content locking.** Content can be edited only in Draft or Rejected. Live campaigns show "Details locked". Updates are filtered server-side by status.
- **"Mark completed".** It replaces "Mark active", which used to hide campaigns because only `Published` is public. Published and Active both show as "Live".
- **Saves report real failures.** A status or progress save that changes 0 rows now shows an error instead of a false success.
- **Validation.** Past event dates are rejected.

## Admin

- The approval card shows the full campaign details and a link to check the map pin.
- Rejecting a campaign requires a reason.
- Reports show the title of the reported campaign.

## Volunteers

- New "Volunteer Shifts" tab (`VolunteerShiftManager.tsx`). The organizer creates shifts for each campaign, with validated slots and times on the event date in PKT, and can close or reopen them.
- The applications tab is renamed "Volunteer Applications".

## Reports

The campaign detail page has a "Report a concern about this drive" button (`ReportCampaignButton.tsx`, `reportService.ts`).

## Database

- New migration: `supabase/migrations/20261214090000_qa_security_and_food_rescue.sql`. **It is not applied to live.** See `MIGRATION_APPLY_GUIDE.md`.
- New isolated test harness: `supabase/tests/rls.test.mjs` (`npm run test:db`).

## Tooling

- Playwright: `playwright.config.ts` and `e2e/*.spec.ts` (`npm run test:e2e`).
- PGlite is used for the isolated DB tests.
- New scripts: `typecheck`, `test:db` and `test:e2e`.

## Not implemented (out of scope for this pass)

- UI for assistance requests from beneficiaries.
- Beneficiary and processor workflows.
- In-app notifications UI.
- A real payment gateway. The checkout is a clearly labelled simulation.

## Known data notes

The organizer's real live campaign "iftar drive for FAST-ISB university workers" has no map pin. Under the content lock, adding one now needs admin help, or the campaign has to be returned to Draft.
