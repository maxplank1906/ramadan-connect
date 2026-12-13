import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test.describe("public visitor", () => {
  test("landing page, navigation and food rescue CTA", async ({ page }) => {
    const watcher = watchErrors(page);
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    for (const name of ["Explore Drives", "Food Rescue", "How It Works", "About"]) {
      await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name })).toBeVisible();
    }
    const cta = page.getByRole("link", { name: "Open the food rescue map" });
    await cta.scrollIntoViewIfNeeded();
    await cta.click();
    await expect(page).toHaveURL(/\/food-rescue$/);
    await expect(page.getByRole("heading", { name: /Good food should reach a table/ })).toBeVisible();
    await expect(page.getByText("Food safety:")).toBeVisible();
    expect(watcher.unexpected()).toEqual([]);
  });

  test("directory search, category filter and empty state", async ({ page }) => {
    await page.goto("/initiatives");
    await expect(page.getByText(/published campaigns? found/)).toBeVisible();
    await page.getByRole("button", { name: "Food Rescue" }).click();
    await expect(page).toHaveURL(/category=food-rescue/);
    await page.getByLabel("Search campaigns").fill("zz-no-such-campaign-zz");
    await expect(page.getByText("0 published campaigns found")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.getByText(/[1-9]\d* published campaigns? found/)).toBeVisible();
  });

  test("map view shows category markers, legend, popup details and directions", async ({ page }) => {
    const watcher = watchErrors(page);
    await page.goto("/initiatives?view=map");
    const markers = page.locator(".leaflet-marker-icon.rc-map-marker");
    await expect(markers.first()).toBeVisible();
    expect(await markers.count()).toBeGreaterThan(3);
    await expect(page.getByRole("list", { name: "Map legend" })).toBeVisible();
    await expect(page.getByRole("link", { name: "OpenStreetMap" }).first()).toBeVisible();

    await markers.first().scrollIntoViewIfNeeded();
    await markers.first().click({ force: true });
    const popup = page.locator(".leaflet-popup-content");
    await expect(popup).toBeVisible();
    const directions = popup.getByRole("link", { name: "Get directions" });
    await expect(directions).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=-?\d+\.\d+,-?\d+\.\d+/);
    await expect(directions).toHaveAttribute("target", "_blank");
    await popup.getByRole("link", { name: /View details/ }).click();
    await expect(page).toHaveURL(/\/campaigns\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { name: "View campaign area on map" })).toBeVisible();
    await expect(page.locator(".leaflet-marker-icon.rc-map-marker")).toHaveCount(1);
    expect(watcher.unexpected()).toEqual([]);
  });

  test("map category filter keeps the map view and only shows that category", async ({ page }) => {
    await page.goto("/initiatives?view=map&category=food-rescue");
    const markers = page.locator(".leaflet-marker-icon.rc-map-marker");
    await expect(markers.first()).toBeVisible();
    const titles = await page.locator(".leaflet-marker-icon.rc-map-marker").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("title")));
    expect(titles.length).toBeGreaterThan(0);
    for (const title of titles) expect(title).toMatch(/^(Food rescue|Surplus food pickup):/);
    await page.getByRole("button", { name: "List" }).click();
    await expect(page).not.toHaveURL(/view=map/);
  });

  test("my-location button handles denied permission gracefully", async ({ browser }) => {
    const context = await browser.newContext({ permissions: [] });
    const page = await context.newPage();
    await page.goto("/initiatives?view=map");
    await page.getByRole("button", { name: "Show my location" }).click();
    await expect(page.getByText(/Location permission was denied|location is unavailable/i)).toBeVisible({ timeout: 15_000 });
    await context.close();
  });

  test("protected pages redirect anonymous visitors to sign-in", async ({ page }) => {
    for (const path of ["/admin", "/organizer", "/volunteer", "/donor", "/my-giving", "/dashboard"]) {
      await page.goto(path);
      await expect(page, `${path} should require sign-in`).toHaveURL(/\/sign-in$/);
    }
  });

  test("unknown routes and invalid campaign ids show not-found states", async ({ page }) => {
    await page.goto("/definitely-not-a-page");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/not found|can.t find|doesn.t exist|lost|wandered off/i);
    await page.goto("/campaigns/not-a-uuid");
    await expect(page.getByText(/not found|unavailable|isn.t available|could not find|wandered off/i).first()).toBeVisible();
  });
});
