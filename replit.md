# Running Ramadan Connect on Replit

## Start the app

Run the **Start application** workflow. It starts the Vite development server on port `5000`.

For local development, run:

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 5000
```

Build the production frontend with:

```sh
npm run build
```

## Supabase configuration

The app can load without Supabase credentials, but authentication and database-backed features require:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Set both as Replit Secrets for development and deployment. Use the Supabase publishable key only; never expose a service-role or secret key in browser code.
