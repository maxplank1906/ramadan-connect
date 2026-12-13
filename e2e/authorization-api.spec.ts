import { expect, test, type APIRequestContext } from "@playwright/test";
import { credentials, env, type Account } from "./helpers";

/**
 * Calls Supabase directly (bypassing the UI) to prove the database — not the
 * route guards — enforces authorization. Every call here is read-only or is
 * expected to be rejected; nothing is modified on success paths.
 */
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;

async function tokenFor(request: APIRequestContext, account: Account) {
  const creds = credentials(account);
  if (!creds) return null;
  const response = await request.post(`${url}/auth/v1/token?grant_type=password`, {
    headers: { apikey: key!, "content-type": "application/json" },
    data: { email: creds.email, password: creds.password },
  });
  if (!response.ok()) return null;
  const body = await response.json();
  return { token: body.access_token as string, userId: body.user.id as string };
}

function headers(token?: string) {
  return { apikey: key!, Authorization: `Bearer ${token ?? key}`, "content-type": "application/json" };
}

test.describe("database authorization (direct API)", () => {
  test.beforeAll(() => { expect(url && key, "Supabase public config must be in .env.local").toBeTruthy(); });

  test("anonymous clients cannot read private tables", async ({ request }) => {
    for (const table of ["profiles", "donations", "assistance_requests", "notifications", "user_roles", "volunteer_applications", "admin_audit_log"]) {
      const response = await request.get(`${url}/rest/v1/${table}?select=*&limit=1`, { headers: headers() });
      const body = response.ok() ? await response.json() : [];
      expect(response.ok() ? body.length : 0, `${table} must not leak rows to anon (HTTP ${response.status()})`).toBe(0);
    }
  });

  test("anonymous clients cannot read organization contact details", async ({ request }) => {
    const response = await request.get(`${url}/rest/v1/organizations?select=contact_email&limit=1`, { headers: headers() });
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });

  test("anonymous clients cannot see unpublished campaigns", async ({ request }) => {
    const response = await request.get(`${url}/rest/v1/campaigns?select=id,status&status=neq.Published`, { headers: headers() });
    expect(await response.json()).toEqual([]);
  });

  test("organizer cannot call admin-only moderation or grant roles", async ({ request }) => {
    const session = await tokenFor(request, "organizer");
    test.skip(!session, "organizer credentials not configured");
    const moderate = await request.post(`${url}/rest/v1/rpc/moderate_campaign`, {
      headers: headers(session!.token),
      data: { target_campaign_id: "00000000-0000-4000-8000-000000000000", decision: "Published", note: null },
    });
    expect(moderate.status()).toBeGreaterThanOrEqual(400);
    expect(await moderate.text()).toMatch(/administrator|permission/i);

    const grant = await request.post(`${url}/rest/v1/user_roles`, {
      headers: headers(session!.token),
      data: { user_id: session!.userId, role: "admin" },
    });
    expect(grant.status(), "role self-grant must be refused").toBeGreaterThanOrEqual(400);

    const approve = await request.post(`${url}/rest/v1/rpc/approve_organizer`, {
      headers: headers(session!.token),
      data: { target_user_id: session!.userId },
    });
    expect(approve.status()).toBeGreaterThanOrEqual(400);
  });

  test("organizer only sees their own profile row", async ({ request }) => {
    const session = await tokenFor(request, "organizer");
    test.skip(!session, "organizer credentials not configured");
    const response = await request.get(`${url}/rest/v1/profiles?select=user_id`, { headers: headers(session!.token) });
    const rows = await response.json();
    expect(rows.every((row: { user_id: string }) => row.user_id === session!.userId)).toBe(true);
  });

  test("donations cannot be inserted directly (only through the validated checkout RPC)", async ({ request }) => {
    const session = await tokenFor(request, "organizer");
    test.skip(!session, "organizer credentials not configured");
    const response = await request.post(`${url}/rest/v1/donations`, {
      headers: headers(session!.token),
      data: { donor_user_id: session!.userId, campaign_id: "5eed2000-0000-4000-8000-000000000001", amount_pkr: 999999, status: "received" },
    });
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });

  test("volunteer cannot call admin RPCs", async ({ request }) => {
    const session = await tokenFor(request, "volunteer");
    test.skip(!session, "volunteer account not confirmed yet");
    const response = await request.post(`${url}/rest/v1/rpc/suspend_campaign`, {
      headers: headers(session!.token),
      data: { target_campaign_id: "00000000-0000-4000-8000-000000000000", reason: "qa" },
    });
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });
});
