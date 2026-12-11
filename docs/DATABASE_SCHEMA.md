# Ramadan Connect Database Schema

## 1. Data Principles

Use PostgreSQL as the source of truth, with Supabase Auth as the identity provider. Use UUID primary keys, `timestamptz` audit timestamps, foreign keys, explicit status constraints, and migrations for all schema/policy changes. Enable RLS on every table reachable through the client API.

Keep public initiative data, private coordination records, and confidential assistance records separate. Do not put assistance requests into public initiative tables or search indexes. No payment or credential data is needed for the MVP.

## 2. Entities

| Entity | Purpose and key relationships |
| --- | --- |
| `profiles` | Minimal application profile keyed by `auth.users.id`; display name and required account metadata only. Avoid copying authentication secrets. |
| `user_roles` | Role assignments for a user, such as donor, volunteer, organizer, beneficiary, or platform administrator. A user may have multiple roles. Do not grant assistance access merely by assigning a broad role. |
| `organizations` | NGO, restaurant, or campaign organization profile and basic public contact/presentation data. |
| `organization_memberships` | User-to-organization membership with an organization-scoped permission level and active/inactive state. |
| `initiatives` | Public coordination record for Sehri, Iftar, food/grocery, surplus food, or Eid campaigns. Includes owner user, optional organization, title, description, lifecycle status, start/end time, and intentionally public area/optional approximate coordinates. |
| `volunteer_signups` | User's signup for an initiative/opportunity, with status and timestamps. Unique active signup per user/initiative. |
| `contribution_offers` | Private coordination offer for food, groceries, or goods. Owned by contributor; may reference an initiative or target organization; contains only necessary description, quantity/availability, coordination status, and private contact data if approved. Not a payment record. |
| `assistance_requests` | Confidential intake record with requester identity/reference, minimum approved needs/contact fields, status, and timestamps. The requester identity mechanism and exact field set must be decided before migration. |
| `audit_events` | Restricted event record for administrative actions and access/mutation of assistance requests. Capture actor, action, target, time, and minimal metadata; do not duplicate sensitive payloads. |

## 3. Proposed Fields and Constraints

Exact names and enums should be finalized in migrations. Suggested baseline:

- All mutable records: `id`, `created_at`, `updated_at`.
- `initiatives`: `owner_user_id`, nullable `organization_id`, `type`, `title`, `summary`, `description`, `status`, `starts_at`, `ends_at`, `public_area`, nullable approximate `latitude`/`longitude`; constrain coordinates and `ends_at >= starts_at` when both exist.
- `volunteer_signups`: `initiative_id`, `volunteer_user_id`, `status`; unique `(initiative_id, volunteer_user_id)` and a foreign-key delete policy that does not silently erase required history.
- `contribution_offers`: `contributor_user_id`, nullable `initiative_id`, nullable `target_organization_id`, `offer_type`, `description`, optional quantity/availability, `status`; require at least one valid coordination target before staff action. Keep private contact details out of public tables.
- `assistance_requests`: requester principal/reference, `status`, minimum intake fields, optional assigned authorized processor, and timestamps. Do not add free-form sensitive notes until access, retention, and audit policy are approved.
- `audit_events`: append-oriented permissions, actor identity, event type, target type/id, timestamp, and redacted metadata. Restrict reads and updates; define retention before production use.

Use database constraints for valid status/type values and ownership references. Avoid arrays or generic JSON blobs for core relationships and authorization fields.

## 4. Lifecycle States

Keep lifecycle vocabularies distinct:
- Initiative: `draft`, `pending_review` (if review is required), `published`, `closed`, `removed`.
- Volunteer signup: `active`, `withdrawn`, and optionally `confirmed` if organizers need confirmation; finalize before UI implementation.
- Contribution offer: `submitted`, `in_coordination`, `completed`, `cancelled`; these states describe coordination only, not verified delivery or financial settlement.
- Assistance request: minimal operational states such as `received`, `in_review`, `resolved`, `closed`; define safe requester-visible wording and who may transition states before launch.

Do not expose internal moderation or casework notes as status labels.

## 5. Relationship Outline

```text
auth.users 1--1 profiles
profiles 1--many user_roles
profiles many--many organizations (through organization_memberships)
profiles 1--many initiatives (owner)
organizations 1--many initiatives
initiatives 1--many volunteer_signups (each signup belongs to one profile)
profiles 1--many contribution_offers
initiatives / organizations 1--many related contribution_offers (optional association)
requester principal 1--many assistance_requests (identity model pending)
profiles 1--many audit_events (actor; sensitive targets are separately restricted)
```

## 6. RLS and Access Policy Requirements

- Public/anonymous read: published initiatives and public organization fields only.
- Authenticated user: read/update own profile and own signups/offers, subject to column minimization.
- Organizer: manage initiatives when owner or an authorized active organization member; read signups and offers only for initiatives/organizations they are allowed to coordinate.
- Beneficiary/requester: read only own assistance request through the selected identity mechanism; never enumerate requests.
- Assistance processor: narrowly scoped role and assignment policy, with access logged. Do not equate `admin` or `organizer` with caseworker without an explicit decision.
- Platform admin: moderation permissions for public content; no default access to assistance request content.
- Prevent client-side writes to role grants, organization authority, audit records, or protected status fields unless a policy explicitly permits them.
- Public organization presentation data is exposed through `public_organizations`; direct table access is limited to organization owners, active members, and platform administrators.

Test policies as anonymous, ordinary authenticated user, cross-user, organization member/non-member, organizer, requester, authorized processor, and administrator. RLS tests are release gates, not optional documentation.

## 7. Indexing and Retention

Index foreign keys and common public directory filters (status, type, start time, and public area as appropriate). Add indexes only for observed query patterns. Search only public initiative title/description and approved public organization fields; never index assistance content or private offer contact fields.

Set retention, deletion, backup expiry, and legal-hold rules for profiles, offers, requests, and audit events before real assistance data is collected. Document how deletion interacts with audit history and operational obligations.

## 8. Decisions Required Before Migrations

- Authenticated requester account versus private no-account/reference workflow; this changes request ownership and recovery design.
- Approved assistance fields, assigned processor role, retention period, and whether any requester-visible status is safe.
- Exact initiative review states and signup/offer transitions.
- Whether organization members can see contributor contact details and which fields are public.
- Deletion/anonymization behavior and audit-event retention.
