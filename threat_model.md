# Threat Model

## Project Overview

Ramadan Connect is a React/TypeScript single-page application built with Vite. Browser clients connect directly to Supabase Auth, Postgres/PostgREST, and Storage using a publishable key; row-level security (RLS), database constraints, triggers, and security-definer RPCs are the backend authorization boundary. The checkout currently records simulated donation pledges and in-kind offers; it does not process real payments. The project has no active deployment reported for this scan.

## Assets

- **Account credentials and sessions** — Supabase Auth credentials and persisted browser sessions permit access to user data and role-scoped workflows.
- **Personal and coordination data** — profiles, organizer applications/documents, volunteer applications, donor receipts, and private in-kind contact information.
- **Campaign and organization integrity** — campaign ownership, publication/moderation status, volunteer screening and capacity, and organizer role grants.
- **Administrative data and secrets** — reports, audit records, Supabase project credentials. Only the publishable key belongs in browser configuration; service-role credentials must remain server-side/secret-managed.

## Trust Boundaries

- **Browser to Supabase API** — all client inputs and identifiers are attacker-controlled, including calls that bypass the UI. Supabase Auth supplies the subject; RLS and database-side validation must authorize every object and transition.
- **Application data to public visitors** — anonymous reads are permitted for intentionally public published campaigns and related presentation data. Private profiles, applications, donations, and coordination contacts must remain private.
- **User to organizer/admin roles** — requested activity preferences are not grants of authority. Organizer approval and administrative actions must be checked in database policies/RPCs.
- **Database to Storage** — private organizer documents require owner/admin access; campaign cover images are public content and must be constrained to their owner.

## Scan Anchors

- Browser entry and routing: `src/app/App.tsx`; Supabase client: `src/lib/supabase.ts`.
- Auth/session and role loading: `src/features/auth/AuthProvider.tsx`, `src/services/authService.ts`, `src/services/profileService.ts`.
- Sensitive client operations: `src/services/adminService.ts`, `src/services/contributionService.ts`, `src/services/volunteerService.ts`, and `src/services/campaignMutationService.ts`.
- Authorization source of truth: all `supabase/migrations/*.sql`, especially RLS policies, grants, triggers, and `SECURITY DEFINER` functions.
- UI route guards are not security controls. No separate server-side application API is present; database policy coverage is critical.

## Threat Categories

### Spoofing and Elevation of Privilege

A user must not forge identity, assign themselves privileged roles, approve their own organizer or volunteer workflows, or perform another user's/admin's actions by invoking Supabase endpoints directly. Authenticated table writes must be scoped to the subject and allowed state transitions; role grants and moderation remain server-controlled.

### Tampering

Client-supplied prices, amounts, ownership fields, statuses, campaign identifiers, and workflow state are untrusted. Donation amounts must derive from database plans; campaign ownership and moderation must be protected; volunteer capacity and application eligibility must be rechecked on writes and transitions.

### Information Disclosure

RLS, column grants, and Storage policies must prevent cross-user access to profiles, receipts, organizer records/documents, and private contacts. Public policies should expose only approved fields and published records. Errors and browser storage must not reveal credentials or unnecessary private data.

### Denial of Service and Abuse

Public submissions, authentication, uploads, and volunteer applications can be abused to consume capacity or impair service. Apply provider/database limits and enforce shift capacity transactionally; client-side validation alone is not authoritative.
