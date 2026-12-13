import { expect, test, type Page } from "@playwright/test";
import { qaTag, signIn, signOut, watchErrors } from "./helpers";

/**
 * Integrated scenario against the configured Supabase project:
 * organizer creates a clearly labelled [QA TEST] food rescue campaign with a map pin
 * → submits → admin reviews and publishes → public directory + map + popup + directions
 * → volunteer applies (if confirmed) → donor pledges (if confirmed)
 * → organizer confirms volunteer, updates progress, completes → it leaves the public map.
 *
 * Records are tagged `[QA TEST yyyymmddhhmm]` and end in the Completed state.
 */
test.describe.configure({ mode: "serial" });

// QA_REUSE_TITLE lets a re-run continue with a campaign already submitted by an earlier run.
const reuseTitle = process.env.QA_REUSE_TITLE;
const title = reuseTitle ?? `${qaTag()} Surplus iftar pickup run`;
let campaignId = "";
let publishedLat = 0;
let publishedLng = 0;
const eventDate = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);

async function openTab(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).first().click();
}

test("organizer creates a campaign with a map pin, a shift, and submits it", async ({ page }) => {
  test.skip(Boolean(reuseTitle), "re-using a campaign submitted by an earlier run");
  const watcher = watchErrors(page);
  await signIn(page, "organizer");
  await page.goto("/organizer");
  await openTab(page, "Create Campaign");
  const editCancel = page.getByRole("button", { name: "Cancel edit" });
  if (await editCancel.isVisible()) await editCancel.click();

  await page.getByLabel("Campaign title").fill(title);
  await page.getByLabel("Campaign category").selectOption("Food rescue");
  await page.getByLabel("Description").fill("QA test record created by the automated end-to-end suite. Not a real appeal — it will be completed automatically.");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Location", { exact: true }).fill("QA test pickup point, F-7 Markaz");
  await page.getByLabel("City").selectOption("Islamabad");
  await page.getByLabel("Event date").fill(eventDate);
  // Map pin is required before continuing.
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/Drop a pin on the public distribution point/)).toBeVisible();

  const picker = page.getByTestId("location-picker-map");
  await picker.click({ position: { x: 260, y: 150 } });
  await expect(picker.locator(".leaflet-marker-icon")).toHaveCount(1);
  const lat = Number(await page.locator('input[name="latitude"]').inputValue());
  const lng = Number(await page.locator('input[name="longitude"]').inputValue());
  expect(lat).toBeGreaterThan(33.4); expect(lat).toBeLessThan(33.9);
  expect(lng).toBeGreaterThan(72.8); expect(lng).toBeLessThan(73.3);
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Meal target").fill("50");
  await page.getByLabel("Required volunteers").fill("3");
  await page.getByLabel("Contact details").fill("qa-test@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(`Map pin: ${lat}, ${lng}`)).toBeVisible();
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Campaign created as a draft." })).toBeVisible();

  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: title }) });
  await expect(card).toBeVisible();
  await expect(card.getByTestId("campaign-status")).toHaveText("Draft");
  await expect(card.getByText(`Map pin: ${lat.toFixed(4)}, ${lng.toFixed(4)}`)).toBeVisible();

  // Volunteer shift on this campaign.
  await openTab(page, "Volunteer Shifts");
  await page.getByLabel("Campaign").selectOption({ label: `${title} · Draft · ${eventDate}` });
  await page.getByLabel("Shift title").fill("QA pickup riders");
  await page.getByLabel("Volunteer places").fill("2");
  await page.getByLabel("What volunteers will do").fill("Collect sealed trays and deliver them within two hours.");
  await page.getByRole("button", { name: "Create shift" }).click();
  await expect(page.getByText("Volunteer shift created.")).toBeVisible();

  await openTab(page, "My Campaigns");
  await card.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByRole("status").filter({ hasText: "submitted to administrators" })).toBeVisible();
  await expect(card.getByTestId("campaign-status")).toHaveText("Pending approval");
  await expect(card.getByRole("button", { name: "Edit details" })).toHaveCount(0);
  await expect(card.getByText("Details locked")).toBeVisible();
  expect(watcher.unexpected()).toEqual([]);
  await signOut(page);
});

test("admin reviews the campaign details and publishes it", async ({ page }) => {
  const watcher = watchErrors(page);
  await signIn(page, "admin");
  await page.goto("/admin");
  await openTab(page, "Campaign Approvals");
  const item = page.locator("li").filter({ hasText: title });
  await expect(item).toBeVisible();
  await expect(item.getByText(/QA test record created by the automated/)).toBeVisible();
  const pin = item.getByRole("link", { name: /Check map pin/ });
  await expect(pin).toHaveAttribute("href", /openstreetmap\.org\/\?mlat=33\.\d+&mlon=7[23]\.\d+/);
  await item.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Campaign approved and published.")).toBeVisible();
  await openTab(page, "Settings");
  await expect(page.getByText(/approve_campaign/).first()).toBeVisible();
  expect(watcher.unexpected()).toEqual([]);
  await signOut(page);
});

test("public visitor finds it in the directory and on the map with directions", async ({ page }) => {
  const watcher = watchErrors(page);
  await page.goto("/initiatives?category=food-rescue");
  await page.getByLabel("Search campaigns").fill(title);
  await expect(page.getByText("1 published campaign found")).toBeVisible();
  await page.getByRole("button", { name: "Map" }).click();
  await expect(page).toHaveURL(/view=map/);
  const marker = page.locator(`.leaflet-marker-icon[title="Food rescue: ${title}"]`);
  await expect(marker).toBeVisible();
  await marker.click({ force: true });
  const popup = page.locator(".leaflet-popup-content");
  await expect(popup.getByText(title)).toBeVisible();
  await expect(popup.getByText(/Food rescue · Open/)).toBeVisible();
  const href = await popup.getByRole("link", { name: "Get directions" }).getAttribute("href");
  const match = href?.match(/destination=(-?\d+\.\d+),(-?\d+\.\d+)/);
  expect(match).not.toBeNull();
  publishedLat = Number(match![1]); publishedLng = Number(match![2]);
  expect(publishedLat).toBeGreaterThan(33.4);
  await popup.getByRole("link", { name: /View details/ }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  campaignId = page.url().split("/campaigns/")[1].split(/[?#]/)[0];
  await expect(page.getByText("QA pickup riders")).toBeVisible();
  await expect(page.getByText("2 of 2 places left")).toBeVisible();
  expect(watcher.unexpected()).toEqual([]);
});

test("volunteer applies for the shift (duplicate prevented)", async ({ page }) => {
  test.skip(!campaignId, "campaign was not published in the previous step");
  await signIn(page, "volunteer");
  await page.goto(`/campaigns/${campaignId}`);
  await page.getByRole("radio", { name: /QA pickup riders/ }).check();
  await page.getByLabel(/Note for the organizer/).fill("QA test volunteer — automated run.");
  await page.getByRole("button", { name: "Apply for this shift" }).click();
  await expect(page.getByText(/You applied|application (was )?sent|submitted/i).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("radio", { name: /QA pickup riders/ })).toBeDisabled();
  await page.goto("/volunteer");
  await expect(page.getByText("QA pickup riders").first()).toBeVisible();
  await signOut(page);
});

test("donor pledges through the simulated checkout and gets a receipt", async ({ page }) => {
  test.skip(!campaignId, "campaign was not published in the previous step");
  await signIn(page, "donor");
  await page.goto(`/campaigns/${campaignId}`);
  await expect(page.getByText(/Demo checkout: payments are simulated/)).toBeVisible();
  // A fresh QA drive has no priced plans, so the donor offers items in kind.
  await page.locator('input[name="checkout-mode"][value="in_kind"]').check({ force: true });
  await page.getByLabel(/Describe the items/).fill("QA test: 5 kg rice (automated test record)");
  await page.getByLabel(/Approximate quantity/).fill("1 bag");
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.getByLabel(/When can the items be collected/).fill("QA test: any weekday evening");
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.getByRole("button", { name: "Send offer to the organizer" }).click();
  await expect(page.getByText(/receipt/i).first()).toBeVisible({ timeout: 15000 });
  await signOut(page);
});

test("organizer confirms the volunteer, updates progress, and completes the campaign", async ({ page }) => {
  test.skip(!campaignId, "campaign was not published in the previous step");
  page.on("dialog", (dialog) => void dialog.accept());
  const watcher = watchErrors(page);
  await signIn(page, "organizer");
  await page.goto("/organizer");

  await openTab(page, "Volunteer Applications");
  const application = page.locator("li").filter({ hasText: title }).filter({ hasText: "QA pickup riders" });
  if (await application.count()) {
    await application.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText("Shift application confirmed.")).toBeVisible();
  }

  await openTab(page, "My Campaigns");
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: title }) });
  await expect(card.getByTestId("campaign-status")).toHaveText("Live");
  const progress = card.getByLabel(/Confirmed meals distributed/);
  await progress.fill("25");
  await progress.blur();
  await expect(page.getByText("Distribution progress updated.")).toBeVisible();

  await page.locator('select[name="campaign_id"]').selectOption({ label: title });
  await page.getByLabel("Update title").fill("QA: first pickup done");
  await page.getByLabel("Message").fill("Automated QA update — 20 meals rescued in the test run.");
  await page.getByRole("button", { name: "Post update" }).click();
  await expect(page.getByText("Campaign update posted.")).toBeVisible();

  await page.goto(`/campaigns/${campaignId}`);
  await expect(page.getByText("QA: first pickup done")).toBeVisible();
  await expect(page.getByText("confirmed meals distributed").locator("..")).toContainText("25");

  await page.goto("/organizer");
  await openTab(page, "My Campaigns");
  await card.getByRole("button", { name: "Mark completed" }).click();
  await expect(page.getByText("Campaign marked completed.")).toBeVisible();
  await expect(card.getByTestId("campaign-status")).toHaveText("Completed");
  expect(watcher.unexpected()).toEqual([]);
  await signOut(page);
});

test("completed campaign leaves the public directory and map", async ({ page }) => {
  test.skip(!campaignId, "campaign was not published in the previous step");
  await page.goto("/initiatives?view=map");
  await expect(page.locator(".leaflet-marker-icon.rc-map-marker").first()).toBeVisible();
  await expect(page.locator(`.leaflet-marker-icon[title="Food rescue: ${title}"]`)).toHaveCount(0);
  await page.goto(`/campaigns/${campaignId}`);
  await expect(page.getByText(/wandered off|not found|unavailable/i).first()).toBeVisible();
});
