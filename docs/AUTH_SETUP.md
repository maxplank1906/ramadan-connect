# Authentication Setup

## Supabase Configuration

1. Create a Supabase project for the environment and apply `supabase/migrations/20261208000000_auth_profiles_and_roles.sql`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the local environment using `.env.example` as the variable-name reference. The publishable key is intended for browser use only with the migration's RLS policies enabled. Never place a service-role key in a `VITE_*` variable or client bundle.
3. Configure Supabase Auth email confirmation and password recovery. Add the local and deployed `/profile-setup` and `/password-reset` URLs to the Supabase redirect allow list.
4. Configure production and preview with separate Supabase projects and redirect allow lists.

Without these settings, auth pages show a setup state and do not pretend to create accounts or sessions.

## Activity Intent and Authorization

Signup activity selections are stored as private `profiles.requested_activities` preferences. They do not create authorization roles. A signup requesting organizer activity starts with `organizer_status = 'pending'`; it gains the organizer role only after an administrator uses the database-checked `approve_organizer` RPC.

Only `user_roles` grants `organizer` or `admin` authorization. The browser has read-only access to the signed-in user's grants. It has no insert/update/delete privileges on that table. `approve_organizer` can grant only the organizer role after checking the caller's admin role. It cannot grant admin.

## First Administrator

There is no default or hardcoded administrator account. A trusted project owner must provision the first admin role directly through the Supabase SQL editor or another service-role-controlled process after verifying the intended account. Never expose the service-role key or add an admin-creation form to the frontend. Additional admin grants remain a trusted operational action outside the browser client.

## Session and Recovery Behavior

Supabase Auth persists and refreshes sessions through the SDK; passwords are sent only to Supabase Auth and are never written to application tables or browser storage by this app. Expired or signed-out sessions lose protected-route access and return to sign-in. Password recovery redirects to `/password-reset`; successful profile or password updates return the user to the appropriate dashboard.

## Access Boundaries

- Profiles are readable by their owner and authorized admins; users may update only their own allowed profile fields.
- Organizer verification is protected by a database trigger and the admin-only approval RPC.
- Role grants are read-only to browser clients. Admin status must be provisioned by trusted operations.
- Assistance-seeker activity is a private profile preference only. It is not a public profile, campaign, or assistance request.
- UI route guards improve navigation; PostgreSQL RLS and the approval RPC remain the authorization boundary.
