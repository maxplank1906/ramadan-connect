# Ramadan Connect Development Roadmap

## Delivery Approach

Build in small vertical slices, prioritizing permission boundaries and real user journeys over breadth. No calendar estimates are assigned because team size, jurisdiction, and pilot readiness are not known. Each phase has a review gate; do not accept real assistance data before the privacy and access decisions are resolved.

## Phase 0: Product and Safety Decisions

- Confirm pilot geography, operating partners, applicable privacy obligations, and support/escalation route.
- Choose requester identity/status model and define who can process assistance requests.
- Approve minimum assistance fields, retention/deletion policy, public-content moderation, and organization membership rules.
- Confirm initiative, signup, and offer status transitions.

**Gate:** product, operations, and security owners sign off on the decisions recorded in [PRD.md](PRD.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), and [SECURITY.md](SECURITY.md). No sensitive production data yet.

## Phase 1: Foundation

- Create React + TypeScript + Vite application and Tailwind configuration.
- Add React Router, accessible app shell, shared design tokens, React Hook Form, Zod, and Lucide React.
- Configure separate Supabase development/staging environments, versioned migrations, and baseline RLS tests.
- Configure Vercel preview deployment without real user data or privileged secrets in the client.

**Acceptance:** app builds and deploys to preview; lint/typecheck/test gates run; anonymous access is limited to intended public tables; no service-role secret is present in client assets.

## Phase 2: Public Initiatives and Organizer Workflow

- Implement public directory, filters, initiative details, and empty/loading/error states.
- Implement authenticated profiles, organization membership, and organizer-owned initiative create/edit/review lifecycle.
- Add responsive and accessible list presentation. Add optional public map only after tile-provider terms and attribution are approved.

**Acceptance:** visitors see only published initiatives; authorized owners can manage their own; cross-user and cross-organization access tests pass; expired/closed content is not presented as currently actionable.

## Phase 3: Volunteer and Contribution Coordination

- Implement volunteer signup, own signup history, and withdrawal.
- Implement food/grocery/surplus contribution offers and restricted organizer coordination views.
- Clarify in UI that offers and signups are coordination records, not confirmed fulfillment or payments.

**Acceptance:** users can only manage their own signup/offer; coordinators see only relevant records; duplicate signups and invalid transitions are prevented by database constraints/policies.

## Phase 4: Confidential Assistance Workflow

- Implement the approved private intake and requester status experience.
- Implement narrowly authorized case processing, audit events, redacted error handling, retention/deletion behavior, and support/escalation guidance.
- Conduct threat-model review and focused authorization/privacy testing before pilot.

**Acceptance:** request data is not accessible through public queries, ordinary organizer/admin screens, logs, analytics, or URLs; authorized access and status changes are auditable; requester recovery behavior is tested.

## Phase 5: Pilot Readiness

- Complete accessibility review against WCAG 2.2 AA target and test keyboard/screen-reader journeys.
- Review privacy notices, operational capacity, moderation process, incident response, backups, and support ownership.
- Test mobile/desktop journeys with pilot users and fix task-blocking issues.
- Confirm production environment separation, migration/rollback procedure, and secret handling.

**Acceptance:** PRD acceptance criteria pass; security release gates pass; partner operations can explain how to respond to requests and reports; no unresolved blocker remains for the selected pilot scope.

## Post-MVP Evaluation

Use observed needs to decide whether to pursue multilingual content, expanded Eid workflows, verified partner processes, notifications, in-platform coordination, delivery planning, or richer aggregate reporting. Each proposal needs privacy, security, accessibility, and operational review. Do not add payments or other third-party integrations without a separate product and security decision.
