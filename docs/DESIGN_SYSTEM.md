# Ramadan Connect Design System

## 1. Product Experience

The interface should feel dependable, welcoming, and practical during time-sensitive community coordination. Favor clear information hierarchy and calm warmth over decorative complexity. The same visual language applies to public listings, organizer tools, and private forms, while confidential assistance screens use especially restrained disclosure and no public-facing status cues.

## 2. Color Tokens

Use color semantically; do not rely on color alone to communicate status.

| Token | Value | Use |
| --- | --- | --- |
| `forest-900` | `#173B2F` | Primary navigation, strong headings, high-emphasis actions |
| `forest-700` | `#245B45` | Primary interactive states and selected navigation |
| `emerald-600` | `#287A58` | Positive action and active states, after contrast verification |
| `cream-50` | `#FBF8EF` | Warm page background and quiet surfaces |
| `white` | `#FFFFFF` | Forms and content surfaces where separation helps |
| `gold-600` | `#8A641F` | Small accent, icon, or border; not small text on cream without contrast testing |
| `ink-900` | `#202A25` | Body text |
| `ink-600` | `#526057` | Secondary text, after contrast verification |
| `line-200` | `#D9DED8` | Dividers and control borders |
| `danger-700` | `#A83232` | Errors and destructive actions, paired with text/icon |

Use a predominantly light canvas with forest-green navigation/actions, cream warmth, and restrained gold detail. Verify actual foreground/background pairs against WCAG AA; adjust tokens rather than assuming a palette is accessible.

## 3. Typography and Layout

- Use a legible sans-serif for interface text and a restrained serif or the same family for headings, depending on available licensed/local assets. Font selection is a launch decision; do not add an unapproved remote font dependency.
- Use a compact, consistent type scale: body text should remain readable at browser zoom; headings should describe the task, not advertise the product.
- Use a spacing scale based on 4px increments, with consistent page gutters and readable line length.
- Use simple rectangular surfaces with modest radius (up to 8px), visible borders, and minimal shadows. Do not nest cards.
- Keep public directory layouts scannable; use compact initiative rows/cards with type, date, area, and state visible without opening each item.
- Responsive layouts should reflow content and controls without horizontal scrolling at narrow widths.

## 4. Components and Patterns

- **Navigation:** semantic header/nav landmarks; expose current location; provide a keyboard-accessible mobile menu.
- **Buttons:** use distinct primary, secondary, and destructive treatments. Icon-only controls require accessible names and tooltips; do not use icon-only actions where meaning is unclear.
- **Forms:** visible labels, short help text for sensitive fields, required/optional indication, inline errors connected to controls, and a clear submit state. Warn before discarding substantial input.
- **Filters:** labeled select/checkbox controls and an obvious reset; selected filters must be announced and reflected in results.
- **Status:** pair concise text with color and, where useful, an icon. Define consistent labels for draft, review, published, closed, and removed initiatives; separately define offer, signup, and assistance statuses.
- **Location:** show public area and map only when intentionally provided. Do not show precise beneficiary locations or private contact details in public views.
- **Feedback:** provide loading, empty, success, and recoverable error states. Use live regions for asynchronous form and status updates.
- **Confirmation:** confirm destructive or irreversible actions and state the consequence in plain language.

## 5. Human-Computer Interaction Principles

- Make the next action and current status obvious; keep labels concrete and avoid community-program jargon.
- Support recognition over recall: retain context, show the selected initiative/organization, and summarize relevant details before submission.
- Prevent errors with constrained status choices, clear input examples, validation before submission, and confirmation for destructive actions.
- Provide timely, specific feedback after signup, offer submission, and request submission without implying fulfillment.
- Minimize data entry and ask only for information necessary for the workflow. Explain why sensitive information is requested.
- Keep public browsing low-friction while gating actions that require an account or authorization.
- Preserve user control: allow cancellation/withdrawal where policy permits and make status changes understandable.
- Treat assistance as a separate confidential workflow, not another public campaign form.

## 6. Accessibility Requirements

Target WCAG 2.2 AA:
- Semantic landmarks, logical heading order, descriptive page titles, and meaningful link text.
- Full keyboard operation, logical focus order, visible focus indicator, and no keyboard traps.
- Text and interactive component contrast at least 4.5:1 for normal text and 3:1 for large text/non-text controls, as applicable.
- Labels and instructions programmatically associated with inputs; errors identified in text and announced to assistive technology.
- Do not convey required fields, status, or errors through color alone.
- Touch targets should be at least 24 by 24 CSS pixels or meet WCAG spacing exceptions; aim larger for primary actions.
- Support 200% zoom/reflow, reduced motion, and high-contrast user settings.
- Maps have an equivalent text/list representation and are not required to complete a task.
- Test representative journeys with keyboard-only navigation and a screen reader before pilot.

## 7. Privacy-Sensitive UX

- Label the assistance path as private and show a concise, jurisdiction-reviewed notice before submission.
- Do not include sensitive request details in browser titles, URLs, confirmation notifications, or public-facing dashboards.
- Display only the minimum fields needed for each role; avoid revealing requester identities in shared/public contexts.
- Explain who can access a request and how to get help outside the platform only after those policies and support routes are confirmed.

## 8. Design Acceptance

A screen is ready when its hierarchy is understandable at mobile and desktop widths; controls have visible labels and focus; errors and statuses are understandable without color; no private assistance information appears in public UI; and the core journey can be completed using keyboard and assistive technology. Exact color pairs and all responsive breakpoints must be verified in the implemented UI.
