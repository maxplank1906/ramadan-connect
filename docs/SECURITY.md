# Ramadan Connect Security and Privacy

## 1. Security Objectives

Protect account credentials, private contributor coordination, and especially confidential assistance requests. Preserve integrity of organizer ownership and request status. Make public initiative information available without exposing private records. The platform is not an emergency-response service and must not imply urgent requests are monitored continuously.

## 2. Data Classification

| Class | Examples | Default handling |
| --- | --- | --- |
| Public | Published initiative title, description, approved public area/time, public organization details | Anonymous read only for published/approved fields |
| Private coordination | Volunteer signup, contribution offer, non-public contact details | Visible to owner and explicitly authorized coordinator only |
| Confidential assistance | Requester identity/contact, requested support, case status/notes | Dedicated restricted access; minimum collection; access and changes audited |
| Credentials/secrets | Auth credentials, Supabase service-role key, deployment secrets | Managed by Supabase/Vercel secret facilities; never committed or sent to browser |

Do not collect payment credentials. Exact personal-data categories, legal basis, retention, and data-subject handling depend on the pilot jurisdiction and remain unresolved.

## 3. Authentication and Authorization

- Use Supabase Auth for identity, with allowed providers and recovery behavior selected before launch.
- Use least privilege and PostgreSQL RLS for every client-accessible table. Test anonymous and authenticated access, cross-user attempts, organization membership, and role boundaries.
- Derive authority from protected role/membership records; users cannot self-assign administrator, organizer, or assistance-processor permissions.
- Scope organizer permissions to owned initiatives or active authorized organization membership.
- Keep assistance processing separate from general administrator and organizer roles; grant it only to explicitly approved, trained personnel and preferably scope by assignment.
- Treat client route guards and hidden UI controls as convenience only, never as authorization.
- Avoid broad `select *` queries and return only fields needed by a screen.

## 4. Assistance Request Safeguards

- Decide requester identity/recovery, authorized processors, intake fields, status visibility, retention, and escalation before implementation or real data collection.
- Request only information necessary to coordinate the stated support; avoid unnecessary identity documents, health data, household details, or free-form notes.
- Keep request rows outside public tables and search; prevent disclosure through URLs, browser storage, notifications, analytics, support screenshots, and client error logs.
- Restrict reads and writes with dedicated RLS policies and verify that public visitors, ordinary users, organizers, and general administrators cannot enumerate or retrieve requests.
- Log sensitive access and changes with actor, action, target, and time, without copying request contents into audit metadata.
- Provide a reviewed notice explaining purpose, access, retention, and a safe contact route. Do not promise confidentiality beyond actual operational and legal controls.
- Establish a process for mistaken, abusive, urgent, or out-of-area submissions before the form is public.

## 5. Secrets, Infrastructure, and Data Handling

- Only the Supabase public/publishable client key may be included in frontend configuration; its exposure is expected and safe only when RLS is correct.
- Never expose the Supabase service-role key or other privileged credentials in source, Vite `VITE_*` variables, static assets, logs, issue reports, or browser storage.
- Use separate development, staging, and production projects; restrict production access and review schema/policy changes.
- Require TLS for hosted traffic and rely on the managed platform's encryption-at-rest controls, verifying settings for the chosen plan and region.
- Do not add file uploads in MVP. Any later upload feature requires type/size checks, private storage policies, malware/content review, retention, and signed-access design.
- Keep dependencies patched, lock dependency versions, and review security advisories relevant to the stack.

## 6. Application and Abuse Risks

- Validate inputs at UI and database boundaries; constrain lengths, enums, dates, coordinates, and state transitions.
- Render user-generated text as text, not trusted HTML. Avoid unsafe HTML insertion; protect against XSS and injection through framework defaults and parameterized database APIs.
- Rate-limit or otherwise control authentication and public submission abuse using a selected, tested mechanism; do not claim a provider is configured until it is.
- Add moderation/report handling for public content before launch. Define who reviews it and how harmful or fraudulent content is removed.
- Prevent enumeration of private records with authorization checks, generic responses where appropriate, and no sequential identifiers.
- Do not expose precise beneficiary locations. Public maps show only intentionally published initiative locations.
- Ensure analytics/monitoring (if later selected) excludes request bodies, contact details, auth tokens, and private query results.

## 7. Auditing, Retention, and Incident Response

Before pilot, define access review, audit retention, backup retention, deletion/anonymization, incident ownership, breach escalation, and restoration tests. Test that audit events cannot be altered by ordinary users and do not contain sensitive payloads. Establish a process to revoke compromised credentials and disable accounts/roles promptly.

Retention and incident obligations must be reviewed against the applicable jurisdiction and Supabase/Vercel configuration; this document is not a legal compliance certification.

## 8. Security Acceptance Gates

- RLS is enabled and tested for every client-exposed table.
- Cross-user, cross-organization, anonymous, and role-escalation tests fail safely.
- Assistance data is inaccessible to public and ordinary product roles; approved sensitive access is auditable.
- The production frontend contains no privileged secrets; environment separation and rotation procedures are documented.
- Privacy notice, collection fields, retention/deletion, moderation, and incident procedures are approved before real requests are accepted.
- No launch claim implies guaranteed fulfillment, emergency response, identity verification, payment processing, or legal compliance that has not been implemented and reviewed.

## 9. Unresolved Decisions

The launch jurisdiction and legal review; requester account/reference model; authorized assistance staff and escalation route; minimum intake fields and retention/deletion schedule; authentication providers and abuse controls; moderation staffing; hosting region/plan; and operational incident ownership must be resolved before pilot. See [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

## 10. Development RLS Review

The six migrations listed in the README were applied to the development Supabase project in order, one transaction per file. Hosted role checks passed for anonymous access, unrelated authenticated users, organization members, requesters, assigned assistance processors, and platform administrators. They confirmed that profile, role, organization-contact, and assistance records remain restricted as intended. Synthetic test accounts and records were created within transactions and rolled back; no production or real-user data was used.

The review found and fixed two policy failures before hosted verification: anonymous and authenticated public reads previously exposed organization contact fields through the base table, and any active organization member could update other members' roles or status. Public reads now use a restricted `public_organizations` view; direct organization access is limited to owners, active members, and platform administrators. Membership updates are limited to organization owners and platform administrators.

The development project did not have migration-history tracking configured, so successful application was verified from the resulting schema and policies. Continue to run the role checks after future policy changes and before adding pilot data.
