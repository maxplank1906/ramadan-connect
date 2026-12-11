# Ramadan Connect

Ramadan Connect is a community-driven web platform for coordinating Ramadan and Eid initiatives. It connects donors, volunteers, NGOs, restaurants, campaign organizers, and people seeking assistance while keeping confidential assistance information private.

This repository is an implementation workspace for a React frontend, Supabase backend, PostgreSQL database policies, and Vercel deployment. It is not a payment processor or emergency-response service.

## Current State

- The React/Vite frontend is implemented.
- Authentication, guided profile setup, donor and volunteer workspaces, organizer dashboard, and admin dashboard are implemented.
- Supabase environment variables are required for authentication and database operations.
- Public campaign pages use centralized Supabase campaign services.
- Organizer and admin operations use centralized service modules.
- Supabase migrations and RLS policies are under `supabase/migrations/`.
- Demo campaign records remain in some legacy frontend components and must not be presented as live data.
- Supabase migrations and RLS policies must be applied and tested before real pilot use.

## Product Scope

Primary MVP features:

- Discover public Sehri, Iftar, food distribution, ration, Eid, and food rescue campaigns.
- Create and manage organizer campaigns through an approved organization workflow.
- Submit and review volunteer applications.
- Record monetary pledges and in-kind contribution offers as coordination requests, not completed payments.
- Submit confidential assistance requests with restricted access.
- List and claim surplus food listings.
- Save campaigns and receive notifications.
- Moderate campaigns and reports through an admin dashboard.
- Audit important administrative actions.

Explicit MVP exclusions:

- Payment collection or money transfer.
- Identity verification or background checks.
- Guaranteed campaign fulfillment.
- Real-time chat.
- SMS/push delivery systems.
- Route planning or delivery dispatch.
- Emergency-response operations.

## Technology Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router
- React Hook Form
- Zod
- Supabase Auth and Supabase JS
- PostgreSQL with Row Level Security
- Leaflet and OpenStreetMap
- Lucide React
- Vercel as the intended deployment platform

## Repository Structure

```text
.
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN_SYSTEM.md
│   ├── DATABASE_SCHEMA.md
│   ├── DEVELOPMENT_ROADMAP.md
│   ├── SECURITY.md
│   └── AUTH_SETUP.md
├── src/
│   ├── app/                 # BrowserRouter and app layout composition
│   ├── components/          # Shared layout and reusable UI components
│   ├── features/
│   │   ├── auth/            # Auth provider, pages, guards, dashboards
│   │   ├── campaigns/       # Campaign detail and contribution/volunteer panels
│   │   ├── home/            # Public homepage sections
│   │   └── initiatives/     # Public directory, filters, repository, and map
│   ├── hooks/               # Reusable React data hooks
│   ├── lib/                 # Centralized Supabase client
│   ├── pages/               # Public route-level pages
│   ├── services/            # Authentication, profile, campaign, organization,
│   │                        # volunteer, contribution, organizer, and admin operations
│   └── styles/              # Global CSS and Tailwind design tokens
├── supabase/
│   ├── migrations/          # Version-controlled SQL migrations
│   └── seed.sql             # Clearly labeled demo data for development
├── PROGRESS.md
├── package.json
└── README.md
```

## Architecture Rules

1. UI components must call service modules rather than querying Supabase directly.
2. Authentication operations belong in `authService` and `AuthProvider`.
3. Profile operations belong in `profileService`.
4. Campaign operations belong in campaign services.
5. Organization operations belong in organization services.
6. Volunteer operations belong in volunteer services.
7. Contribution operations belong in contribution services.
8. Admin operations belong in admin services.
9. React route guards improve navigation but do not provide authorization.
10. PostgreSQL RLS and database functions are the real authorization boundary.
11. Browser code must never contain a Supabase service-role or secret key.
12. Assistance requests must remain separate from public campaign data.

## Supabase Configuration

Copy the environment example:

```powershell
Copy-Item .env.example .env.local
```

Set these variables in `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-KEY
```

Never place a service-role or secret key in `.env.local`, `VITE_*` variables, source code, browser logs, or static assets.

Restart Vite after changing environment variables:

```powershell
npm run dev -- --host 127.0.0.1
```

## Migration Order

Apply migrations in Supabase SQL Editor in this order:

1. `supabase/migrations/20261208000000_auth_profiles_and_roles.sql`
2. `supabase/migrations/20261208000000_organizer_campaign_management.sql`
3. `supabase/migrations/20261208010000_admin_governance.sql`
4. `supabase/migrations/20261208100000_real_backend_core.sql`
5. `supabase/migrations/20261208100001_real_backend_rls.sql`
6. `supabase/migrations/20261208100002_profiles_hardening.sql`
7. `supabase/migrations/20261211090000_donation_checkout.sql`
8. `supabase/migrations/20261212090000_hide_anonymous_supporter_messages.sql`
9. `supabase/migrations/20261212100000_campaign_donation_plans.sql`

After each migration:

- Confirm successful execution.
- Review duplicate policies and existing objects.
- Check tables, functions, triggers, grants, and indexes.
- Do not proceed to live data entry until the migrations are stable.

## Supabase Auth Redirects

Configure these URL values in Supabase Auth:

```text
http://127.0.0.1:5173/profile-setup
http://127.0.0.1:5173/password-reset
http://localhost:5173/profile-setup
http://localhost:5173/password-reset
```

Replace the localhost URLs with deployed URLs for production.

## Storage

Campaign cover uploads use the `campaign-covers` bucket.

Expected limits:

- Maximum 5 MB
- JPG, PNG, and WebP MIME types
- Public read access only if campaign media is intended to be public
- Authenticated owner-scoped insert/update/delete permissions

Organizer documents use the private `organizer-documents` bucket.

- Documents must not be publicly readable.
- Browser access must use short-lived signed URLs.
- Only authorized administrators and the applicant should receive document access.

## Role Model

Roles are stored in `public.user_roles` and must not be granted by frontend form input.

Roles include:

- `donor`
- `volunteer`
- `organizer`
- `beneficiary`
- `assistance_processor`
- `admin`

Organizer verification is a separate application/status workflow. Selecting Organizer during signup does not automatically grant the organizer role. A trusted administrator must approve it through a database-checked function.

The first administrator must be provisioned directly in Supabase SQL or by a trusted server-side process.

## Database Security Summary

The real-backend migrations enable RLS on all covered tables.

Public access is limited to:

- Approved published campaign records.
- Public organization and campaign presentation fields.
- Open public rescue listings.

Private records are limited to:

- Profile owners and administrators.
- Campaign contributors and authorized campaign managers.
- Volunteer applicants and authorized campaign managers.
- Saved campaign owners.
- Notification recipients.
- Report submitters and administrators.
- Assistance requesters, assigned processors, and explicitly authorized assistance processor roles.

Audit logs are administrator-readable and append through privileged database functions.

Security is not considered verified until migrations run successfully and cross-role RLS tests pass.

## Running the Project

Install dependencies:

```powershell
npm install
```

Start the local development server:

```powershell
npm run dev -- --host 127.0.0.1
```

Build for production:

```powershell
npm run build
```

Preview a production build:

```powershell
npm run preview
```

## Testing Requirements

Before accepting real users, test:

- Anonymous public reads.
- Signup and email confirmation.
- Login, logout, password reset, and session expiration.
- Profile owner isolation.
- Cross-user campaign access.
- Cross-organization organizer access.
- Organizer verification approval.
- Campaign moderation and publication.
- Volunteer application ownership and withdrawal.
- Donation/in-kind contribution privacy.
- Assistance-request confidentiality.
- Rescue listing and claim ownership.
- Saved campaign isolation.
- Notification recipient isolation.
- Report submission and administrator resolution.
- Audit log append/read restrictions.
- Cover upload and private document signed URLs.

## Demo Data

`supabase/seed.sql` contains clearly labeled demo records only.

- It does not contain real user PII.
- It should only run in development or staging.
- It creates sign-in-ready demo accounts and sample activity.
- It must not run against a production Supabase project.

After applying all migrations, including `20261212110000_organizer_application_wizard.sql`, run `supabase/seed.sql` against the development Supabase project. The demo accounts use this shared development-only password:

`RamadanDemo2027!`

| Role | Email |
| --- | --- |
| Donor | `seed.donor.1@ramadan-connect.invalid` |
| Volunteer | `seed.volunteer@ramadan-connect.invalid` |
| Organizer | `seed.organizer.1@ramadan-connect.invalid` |
| Administrator | `seed.admin@ramadan-connect.invalid` |

The seed script confirms these reserved `.invalid` addresses directly for development; do not reuse this password or these accounts outside a local/demo project.

Legacy demo campaign components remain in the workspace and should be removed or isolated before production launch.

## Documentation

- Product requirements: `docs/PRD.md`
- Architecture: `docs/ARCHITECTURE.md`
- Design system: `docs/DESIGN_SYSTEM.md`
- Database schema: `docs/DATABASE_SCHEMA.md`
- Development roadmap: `docs/DEVELOPMENT_ROADMAP.md`
- Security: `docs/SECURITY.md`
- Auth setup: `docs/AUTH_SETUP.md`
- Implementation progress: `PROGRESS.md`

## Handoff Notes for AI Agents

Before editing:

1. Read `PROGRESS.md`.
2. Read the relevant files in `docs/`.
3. Keep database operations inside `src/services/`.
4. Keep RLS and role grants in Supabase migrations.
5. Do not add direct role-grant UI.
6. Do not expose service-role credentials.
7. Do not treat frontend route guards as authorization.
8. Do not present demo campaigns or donations as real achievements.
9. Add loading, error, empty, and mutation refresh states.
10. Run `npm run build` after frontend changes.
11. Test migration SQL and RLS in Supabase before claiming security.
