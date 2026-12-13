import { expect, test, type Page } from "@playwright/test";
import { requireAccount, watchErrors } from "./helpers";

/**
 * Registers the volunteer and donor test accounts through the real sign-up wizard.
 * One-time setup: `QA_RUN_SIGNUP=1 npx playwright test e2e/signup.spec.ts`.
 * Opt-in because every run sends real confirmation emails and Supabase rate-limits them (HTTP 429).
 */
const signupEnabled = process.env.QA_RUN_SIGNUP === "1";

async function register(page: Page, account: "volunteer" | "donor", activity: "Volunteer" | "Donor") {
  test.skip(!signupEnabled, "one-time account setup; set QA_RUN_SIGNUP=1 to run");
  const creds = requireAccount(account);
  const watcher = watchErrors(page);
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill(`QA ${activity} Tester`);
  await page.getByLabel("Email").fill(creds.email);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator('input[name="password"]').fill(creds.password);
  await page.locator('input[name="confirmPassword"]').fill(creds.password);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Preferred city").selectOption("Islamabad");
  const box = page.getByRole("checkbox", { name: activity });
  if (!(await box.isChecked())) await box.check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(`Email: ${creds.email}`)).toBeVisible();
  const signupResponse = page.waitForResponse((response) => response.url().includes("/auth/v1/signup"), { timeout: 20_000 }).catch(() => null);
  await page.getByRole("button", { name: "Create account" }).click();
  const response = await signupResponse;
  if (response) {
    const body = (await response.text()).replace(/"(access_token|refresh_token)":"[^"]+"/g, '"$1":"<redacted>"');
    test.info().annotations.push({ type: "signup-response", description: `${response.status()} ${body.slice(0, 300)}` });
    console.log(`signup ${account}: HTTP ${response.status()} ${body.slice(0, 200)}`);
  }

  const outcome = page.getByRole("status").filter({ hasText: /confirmation link/i })
    .or(page.getByText(/already exists/i))
    .or(page.getByRole("heading", { name: /profile/i }));
  await expect(outcome.first()).toBeVisible({ timeout: 20_000 });
  const text = await outcome.first().innerText();
  test.info().annotations.push({ type: "result", description: `${account}: ${text.slice(0, 160)}` });
  expect(watcher.unexpected().filter((line) => !line.includes("/auth/v1/signup"))).toEqual([]);
}

test("register volunteer test account through the sign-up wizard", async ({ page }) => {
  await register(page, "volunteer", "Volunteer");
});

test("register donor test account through the sign-up wizard", async ({ page }) => {
  await register(page, "donor", "Donor");
});

test("sign-up validation rejects short password and mismatched confirmation", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill("QA Validation");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Email").fill("qa.validation@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator('input[name="password"]').fill("short");
  await page.locator('input[name="confirmPassword"]').fill("different1");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Use at least 10 characters.")).toBeVisible();
});
