---
name: Lantern Light design system
description: Visual direction and shared UI building blocks every new screen should reuse.
---

The app uses the "Lantern Light" concept: night-green surfaces (`lantern-glow`, `pattern-geo`), lantern gold accents, parchment cream background, Fraunces display + Plus Jakarta Sans body.

**Why:** The user asked for a professional, non-"vibe coded" look with good animation; laptop-first (1280–1600px), mobile polish not required.

**How to apply:**
- New public pages start with `PageHero` (breadcrumbs + eyebrow + title); signed-in workspaces go through `DashboardFrame` with `sections`/`activeSection`/`onSectionChange` instead of their own tab nav.
- Use `Reveal` for scroll-in, `ProgressBar`/`AnimatedNumber` for figures, `EmptyState`, `Badge`, `useToast` for feedback.
- Sample campaigns must use the visible “Sample drive” badge and must not display verified-organizer status.
- Remote campaign photos use Pexels URLs; check they return 200 before using.
