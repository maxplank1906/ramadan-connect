# Ramadan Connect Product Requirements

## 1. Product Summary

Ramadan Connect is a community-driven platform for coordinating Ramadan and Eid initiatives among donors, volunteers, NGOs, restaurants, campaign organizers, and people seeking assistance. It brings public initiatives and volunteer opportunities into one place while providing a separate, confidential path for assistance requests.

The product coordinates community activity; it is not a payment processor, emergency service, identity-verification provider, or guarantee that a donation or request will be fulfilled.

## 2. Goals and Success Measures

### Product goals
- Make relevant, currently published Sehri, Iftar, food/grocery, surplus-food, and Eid campaigns easy to discover.
- Let organizers publish and manage initiatives and volunteer opportunities.
- Let volunteers express interest and contributors offer support without exposing beneficiary information.
- Give people seeking assistance a private way to submit and track a request.
- Give administrators a manageable way to review public listings and respond to abuse.

### MVP measures
Instrument aggregate counts, without putting assistance details into analytics:
- Published initiatives by type and their active/expired status.
- Volunteer signups and contribution offers submitted.
- Assistance requests received and their high-level processing status, accessible only to authorized staff.
- Completion of the key journeys in the acceptance criteria.

Targets and analytics retention are to be set after a pilot; the MVP must not claim impact it cannot verify.

## 3. Users and Permissions

One account may hold more than one role. Organization membership is scoped to an organization; role assignment must not by itself grant access to confidential assistance records.

| User | Core permissions |
| --- | --- |
| Public visitor | Browse and filter published initiatives; view public details and volunteer opportunities. No access to private contact or assistance data. |
| Donor / contributor | Manage own contribution offers; view only the information needed to coordinate an offer. No beneficiary case access. |
| Volunteer | Submit or withdraw own volunteer signup; view public opportunity details and own signup status. |
| Campaign organizer | Create and manage initiatives they own; review signups/offers linked to those initiatives. Cannot access assistance requests by default. |
| NGO / restaurant | Participate as an organization; authorized members manage that organization's published initiatives and offers. |
| Beneficiary / requester | Submit an assistance request and, if the selected account model permits, view only their own request and status. No public listing of requests. |
| Platform administrator | Manage accounts, platform configuration, and public-content moderation. Any access to request details must be restricted, justified, and auditable under an approved policy. |

## 4. MVP Scope

### Included
- Responsive public directory of published initiatives, with type and status filters and initiative detail pages.
- Organizer-owned initiative creation, editing, submission, and lifecycle status management.
- Volunteer opportunity details and signup/withdrawal.
- Food, grocery, and surplus-food contribution offers, recorded as coordination requests rather than financial transactions.
- A confidential assistance-request intake and restricted status workflow.
- Basic administrative review of public initiatives and reports of problematic content.
- Role- and ownership-aware authorization, audit-relevant events, and accessible forms.

### Explicitly excluded from MVP
- Online payments, fundraising checkout, escrow, receipts, or tax claims.
- Automated identity/background checks, eligibility scoring, or guaranteed fulfillment.
- Real-time chat, push/SMS campaigns, route optimization, delivery dispatch, and inventory forecasting.
- Artificially generated campaigns, demo integrations, or unverified impact reporting.

## 5. Functional Requirements

1. Visitors can browse published initiatives and filter by initiative type and active status.
2. An initiative detail page shows its purpose, organizer, timing, public area/location, participation instructions, and availability/status. Private assistance data is never displayed there.
3. An authenticated, authorized organizer can create and edit initiatives for an organization they belong to. Public visibility follows the review/publishing policy defined for the pilot.
4. Volunteers can submit and withdraw a signup for an eligible opportunity, and can see their own signup status. Organizers see only signups for initiatives they manage.
5. Contributors can submit and manage their own food, grocery, or surplus-food offer. An organizer sees offers only when they are relevant to an initiative they manage or explicitly assigned to coordinate. No monetary payment is collected.
6. A requester can submit an assistance request through a non-public form. The form collects only fields approved for the launch jurisdiction and explains how the information will be used. The requester can receive a reference/status only through the approved identity model.
7. Authorized assistance staff can update request status and record the minimum operational notes allowed by policy. Every access or change to sensitive request data is auditable.
8. Administrators can review public content and apply moderation actions. Administrative access does not imply unrestricted access to assistance details.
9. Forms validate input, explain errors in context, and preserve entered non-sensitive information when validation fails.
10. The interface clearly distinguishes public information, private coordination information, and confidential assistance information.

## 6. User Journeys

### Find and join an initiative
Visitor opens the directory, filters initiatives, reviews a detail page, signs in if required, submits a volunteer signup, and can later view or withdraw that signup.

### Organize a drive
An organizer signs in, selects an authorized organization, creates an initiative with timing and public-area details, submits it for any required review, and manages signups and relevant contribution offers.

### Offer food or goods
A donor or restaurant signs in, describes the food/goods and quantity or availability, optionally associates the offer with a published initiative, and sees the offer's coordination status. No payment step is presented.

### Request assistance privately
A requester opens the confidential request form, reviews a concise privacy notice, submits only required information, and receives the next step or a private reference according to the launch's approved account/contact model. They never need to publish their request.

### Moderate public content
An administrator reviews a submitted public initiative, publishes it or returns/removes it with a reason, and can review the action history. Assistance records are outside this workflow unless separately authorized.

## 7. Application Pages

- Public home / initiative discovery
- Initiative directory and filters
- Initiative detail
- Sign in / account registration (exact auth methods pending decision)
- Role-aware dashboard: own initiatives, signups, and contribution offers
- Initiative create/edit form
- Volunteer signup confirmation and own signups
- Contribution offer form and own offers
- Confidential assistance request form and private status view, subject to identity-model decision
- Organization membership/settings (minimum membership management needed for ownership)
- Administrative public-content review
- Privacy, terms, and contact/support information

## 8. Non-Functional Requirements

- Responsive, usable on current mobile and desktop browsers.
- WCAG 2.2 AA as the accessibility target, including keyboard use, visible focus, labels, contrast, status announcements, and understandable validation.
- Enforce authorization in PostgreSQL Row Level Security (RLS), not only in the React interface.
- Keep sensitive assistance data out of public queries, URLs, client logs, analytics, and search indexing.
- Use TLS in transit and managed encryption at rest provided by the hosting platform; establish retention/deletion rules before collecting real requests.
- Use a maintainable React + TypeScript + Vite structure, with automated checks for critical access boundaries and workflows.
- Public initiative content must have clear lifecycle/status semantics and avoid presenting expired activity as actionable.

## 9. Acceptance Criteria

- A visitor can discover and open a published initiative on mobile and desktop using keyboard or touch.
- Unauthorized users cannot create or modify another organizer's initiative or view another person's signup/offer.
- A volunteer can submit, see, and withdraw their own signup; the owning organizer can see it.
- A submitted contribution offer is not represented as a completed donation or payment.
- An assistance request is absent from public pages, directory/search results, and ordinary organizer/admin views; only the approved authorized role can access it, with auditable access.
- Invalid forms provide programmatic labels and actionable errors without losing valid entries.
- No launch content promises fulfillment, vetting, payments, or integrations that the platform does not provide.

## 10. Future Possibilities (Not MVP Commitments)

Potential later work includes multilingual content, verified partner workflows, in-platform coordination, delivery planning, carefully governed notifications, richer reporting, and expanded Eid campaigns. Each requires discovery, privacy review, and explicit acceptance criteria before implementation.

## 11. Open Product Decisions

Before a real pilot, decide the launch jurisdiction and applicable privacy/retention obligations; whether requesters need accounts or may use an alternative private reference flow; who can process assistance requests; the public-listing moderation policy; and the operational meaning of offer/request statuses. See [SECURITY.md](SECURITY.md) and [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).
