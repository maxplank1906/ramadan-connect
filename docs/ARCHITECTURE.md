# Ramadan Connect Architecture

## 1. Principles

- Keep public initiative discovery separate from private coordination and confidential assistance data.
- Treat the database as the authorization boundary: UI checks improve usability, while PostgreSQL RLS enforces access.
- Use the supplied stack without adding integrations that have not been selected or configured.
- Start with a modular React application and a small relational schema; split services only when real operational needs justify it.

## 2. System Context

```text
Browser (React + TypeScript + Vite)
  | React Router; feature modules; React Hook Form + Zod
  | Supabase client using the public project URL and publishable client key
  v
Supabase Auth --> PostgreSQL + RLS
  ^                  |
  |                  +-- profiles, roles, organizations, initiatives,
  |                      signups, offers, assistance requests, audit events
  |
Vercel: static frontend hosting and deployment

Leaflet / OpenStreetMap: optional presentation of public initiative locations only
```

This describes intended boundaries, not configured services. No payment, email/SMS, geocoding, identity-verification, or messaging integration is assumed. The Supabase service-role key must never be shipped to the browser. If a privileged server operation becomes necessary, it must run in a controlled server-side environment and be separately reviewed.

## 3. Application Structure

Recommended feature-oriented layout:

```text
src/
  app/                 # router, providers, app shell, route guards for UX
  components/          # accessible shared controls and layout primitives
  features/
    initiatives/       # directory, detail, create/edit, data access
    volunteer/         # signup and own-signup views
    contributions/     # food/goods offers and coordination status
    assistance/        # private request intake/status; tightly scoped queries
    organizations/     # organization and membership views
    administration/    # public-content moderation
  lib/                 # Supabase client, schemas, shared utilities
  styles/              # Tailwind setup, tokens, global styles
```

Feature modules own their forms, schemas, queries, and UI. Shared components must not hide authorization assumptions. Route guards are not security controls; every database operation is subject to RLS.

## 4. Routes and Page Ownership

- `/` and `/initiatives`: public discovery, using only published initiative data.
- `/initiatives/:id`: public detail for a published initiative.
- `/sign-in`, `/sign-up`: account access, subject to the selected Supabase Auth configuration.
- `/dashboard`: authenticated user's own activity and authorized organization activity.
- `/initiatives/new`, `/initiatives/:id/edit`: organizer create/edit; ownership checked in the database.
- `/opportunities/:id`: opportunity detail and volunteer signup.
- `/contributions/new`, `/contributions`: create and view own contribution offers.
- `/assistance/new`, `/assistance/:id`: confidential request flow; exact requester access model is an open decision.
- `/organizations`: organization membership features, limited to approved MVP needs.
- `/admin/review`: public-content moderation only; assistance access is not implied.

Route names are proposed; keep public/private boundaries even if URLs change.

## 5. Data and Authorization Flow

1. The browser authenticates through Supabase Auth and uses the public client configuration.
2. Feature queries select only fields required by that screen. Public queries expose published initiative fields only.
3. PostgreSQL RLS checks the authenticated principal, ownership, organization membership, and applicable role for every read/write.
4. Sensitive assistance reads and mutations use a dedicated policy and produce auditable events. Ordinary organizer and moderation queries cannot access them.
5. Form validation runs in the browser with Zod for feedback and is repeated with database constraints/policies where applicable. Client validation never substitutes for server/database validation.

Prefer explicit select lists and narrow query helpers. Avoid loading confidential records into general dashboards, global caches, URL parameters, browser storage, or generic error/analytics payloads.

## 6. Database and Domain Boundaries

The relational model is specified in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). Main domains are:
- Identity and authorization: profiles, user roles, organizations, organization memberships.
- Public coordination: initiatives and volunteer signups.
- Private contribution coordination: contribution offers.
- Confidential assistance: assistance requests and audit events.

Do not make an assistance request a subtype of a public initiative. Public location fields belong to initiatives only. Do not store payment credentials or payment records in the MVP.

## 7. Maps and External Services

Leaflet may render approximate locations for public initiatives. Use only locations organizers intend to publish; never place assistance-request locations on public maps. Select an OpenStreetMap tile provider and confirm attribution, rate limits, privacy implications, and terms before deployment. No geocoding service is implied. A list view must remain usable when map tiles are unavailable.

## 8. Quality Attributes and Operations

- TypeScript strictness and shared Zod schemas for user-entered forms.
- Accessible loading, empty, success, and error states; forms work without pointer input.
- Automated tests for RLS boundaries, ownership, status transitions, and critical journeys.
- Separate development/staging/production Supabase projects and Vercel environments before real user data is accepted.
- Keep migrations versioned and review policy changes as security-sensitive code.
- Add error monitoring only after selecting a provider and configuring PII scrubbing; it is not an assumed integration.

## 9. Architecture Decisions to Resolve

- Requester identity and private status delivery: authenticated account only or an alternative private reference flow.
- Who is authorized to process assistance cases, and how emergency or misdirected requests are handled.
- Initiative moderation/publishing model and whether any organization verification is required.
- OpenStreetMap tile service and production privacy/usage requirements.
- Whether any server-side functions are needed for controlled privileged operations; do not expose service credentials to avoid making this decision prematurely.
