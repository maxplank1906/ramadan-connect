import { expect, test } from "@playwright/test";
import { signIn, signOut, watchErrors } from "./helpers";

test.describe("authentication", () => {
  test("invalid credentials show a clear error and stay on sign-in", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("qa.nobody@example.com");
    await page.getByLabel("Password").fill("definitely-wrong-password");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test("empty sign-in form is validated client-side", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  });

  test("admin signs in, reaches the admin console, survives reload, then logs out", async ({ page }) => {
    const watcher = watchErrors(page);
    await signIn(page, "admin");
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Admin dashboard" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Admin dashboard" })).toBeVisible();
    await expect(page.getByText("Registered users")).toBeVisible();
    await signOut(page);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(watcher.unexpected()).toEqual([]);
  });

  test("organizer signs in, cannot open the admin console", async ({ page }) => {
    await signIn(page, "organizer");
    await page.goto("/organizer");
    await expect(page.getByRole("heading", { name: "Organizer dashboard" })).toBeVisible();
    await page.goto("/admin");
    await expect(page).not.toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Admin dashboard" })).toHaveCount(0);
    await signOut(page);
  });

  test("volunteer cannot open organizer or admin areas", async ({ page }) => {
    await signIn(page, "volunteer");
    for (const path of ["/organizer", "/admin"]) {
      await page.goto(path);
      await expect(page, `${path} must not be reachable`).not.toHaveURL(new RegExp(`${path}$`));
    }
    await signOut(page);
  });
});
