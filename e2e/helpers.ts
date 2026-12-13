import { expect, type Page, test } from "@playwright/test";
import { loadTestEnv } from "./env";

export const env = loadTestEnv();

export type Account = "admin" | "organizer" | "volunteer" | "donor";

export function credentials(account: Account) {
  const key = account.toUpperCase();
  const email = env[`E2E_${key}_EMAIL`];
  const password = env[`E2E_${key}_PASSWORD`];
  return email && password ? { email, password } : null;
}

/** Skips the current test when a credential is not configured locally. */
export function requireAccount(account: Account) {
  const creds = credentials(account);
  test.skip(!creds, `E2E_${account.toUpperCase()}_EMAIL / _PASSWORD not set in .env.test.local`);
  return creds!;
}

/** A unique, clearly-labelled tag for records created by tests. */
export function qaTag() {
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
  return `[QA TEST ${stamp}]`;
}

export async function signIn(page: Page, account: Account) {
  const creds = requireAccount(account);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(creds.email);
  await page.getByLabel("Password").fill(creds.password);
  await page.getByRole("button", { name: "Log in" }).click();
  const unconfirmed = page.getByText(/Confirm your email address before signing in/);
  const outcome = await Promise.race([
    page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), { timeout: 20_000 }).then(() => "signed-in" as const),
    unconfirmed.waitFor({ timeout: 20_000 }).then(() => "unconfirmed" as const),
  ]);
  test.skip(outcome === "unconfirmed", `${account} account email is not confirmed yet`);
  await expect(page).not.toHaveURL(/\/sign-in/);
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: /log out|sign out/i }).first().click();
  await expect(page.getByRole("link", { name: "Log in" }).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForFunction(() => !Object.keys(localStorage).some((key) => key.endsWith("-auth-token")), undefined, { timeout: 15_000 });
}

/**
 * Collects console errors and failed requests. Map tiles and the known
 * "food rescue migration not applied" probe are excluded and reported separately.
 */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  const expected: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text().slice(0, 200)}`);
  });
  page.on("response", (response) => {
    const url = response.url();
    if (response.status() < 400 || url.includes("tile.openstreetmap.org")) return;
    const line = `${response.status()} ${response.request().method()} ${url.split("?")[0]}`;
    if (url.includes("/food_rescue_listings") && response.status() === 400) expected.push(line);
    else errors.push(line);
  });
  return {
    errors,
    expected,
    /** Console errors caused by the expected 400s are dropped. */
    unexpected() {
      const expectedCount = expected.length;
      let consoleToDrop = expectedCount;
      return errors.filter((line) => {
        if (consoleToDrop > 0 && line.startsWith("console: Failed to load resource: the server responded with a status of 400")) { consoleToDrop--; return false; }
        return true;
      });
    },
  };
}
