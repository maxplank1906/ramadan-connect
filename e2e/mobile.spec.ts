import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test.describe("mobile viewport", () => {
  test("mobile navigation menu opens and links to food rescue", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeHidden();
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: "Food Rescue" }).click();
    await expect(page).toHaveURL(/\/food-rescue$/);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, "no horizontal overflow").toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  });

  test("map renders markers and popups on a phone", async ({ page }) => {
    await page.goto("/initiatives?view=map");
    const marker = page.locator(".leaflet-marker-icon.rc-map-marker").first();
    await expect(marker).toBeVisible();
    await marker.click({ force: true });
    await expect(page.locator(".leaflet-popup-content").getByRole("link", { name: "Get directions" })).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
  });

  test("organizer dashboard and location picker are usable on a phone", async ({ page }) => {
    await signIn(page, "organizer");
    await page.goto("/organizer");
    await expect(page.getByRole("heading", { name: "Organizer dashboard" })).toBeVisible();
    await page.getByRole("button", { name: "Create Campaign", exact: true }).first().click();
    await page.getByLabel("Campaign title").fill("Mobile layout check (not saved)");
    await page.getByLabel("Description").fill("Checking the wizard layout on a phone; this draft is never submitted.");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByTestId("location-picker-map")).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
    await page.goto("/");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("button", { name: "Log out" }).click();
    await expect(page.getByRole("link", { name: "Log in" }).first()).toBeVisible();
  });
});
