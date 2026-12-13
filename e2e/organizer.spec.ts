import { expect, test } from "@playwright/test";
import { signIn, signOut, watchErrors } from "./helpers";

test.describe("organizer workspace", () => {
  test("every section loads without failed requests", async ({ page }) => {
    const watcher = watchErrors(page);
    await signIn(page, "organizer");
    await page.goto("/organizer");
    for (const section of ["Overview", "My Campaigns", "Create Campaign", "Volunteer Shifts", "Volunteer Applications", "Food Rescue", "Contributions", "Organization Profile", "Settings"]) {
      await page.getByRole("button", { name: section, exact: true }).first().click();
      await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    }
    // Food rescue listings report clearly when the database update is missing.
    await page.getByRole("button", { name: "Food Rescue", exact: true }).first().click();
    await expect(page.getByText(/Surplus food listings are not switched on yet|List surplus food for pickup/)).toBeVisible();
    expect(watcher.unexpected()).toEqual([]);
    await signOut(page);
  });

  test("live campaigns are locked: no edit button, lifecycle buttons match backend rules", async ({ page }) => {
    await signIn(page, "organizer");
    await page.goto("/organizer");
    await page.getByRole("button", { name: "My Campaigns", exact: true }).first().click();
    const cards = page.locator("article").filter({ has: page.getByTestId("campaign-status") });
    await expect(cards.first()).toBeVisible({ timeout: 15_000 });
    const count = await cards.count();
    for (let index = 0; index < count; index++) {
      const card = cards.nth(index);
      const status = ((await card.getByTestId("campaign-status").textContent()) ?? "").trim();
      const hasEdit = await card.getByRole("button", { name: "Edit details" }).count();
      const hasSubmit = await card.getByRole("button", { name: "Submit for review" }).count();
      const hasComplete = await card.getByRole("button", { name: "Mark completed" }).count();
      const hasActive = await card.getByRole("button", { name: "Mark active" }).count();
      expect(hasActive, "the old 'Mark active' button that hid campaigns is gone").toBe(0);
      if (status === "Draft" || status === "Rejected") { expect(hasEdit).toBe(1); expect(hasSubmit).toBe(1); expect(hasComplete).toBe(0); }
      else if (status === "Live") { expect(hasEdit).toBe(0); expect(hasComplete).toBe(1); }
      else { expect(hasEdit).toBe(0); expect(hasSubmit).toBe(0); expect(hasComplete).toBe(0); }
    }
    await signOut(page);
  });

  test("campaign wizard rejects missing fields, past dates and a missing map pin", async ({ page }) => {
    await signIn(page, "organizer");
    await page.goto("/organizer");
    await page.getByRole("button", { name: "Create Campaign", exact: true }).first().click();
    const editCancel = page.getByRole("button", { name: "Cancel edit" });
    if (await editCancel.isVisible()) await editCancel.click();
    await page.getByLabel("Campaign title").fill("ab");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter a title with at least 3 characters.")).toBeVisible();
    await page.getByLabel("Campaign title").fill("Validation check (never saved)");
    await page.getByLabel("Description").fill("Twenty-plus characters of description text.");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("Location", { exact: true }).fill("Somewhere");
    await page.getByLabel("Event date").fill("2020-01-01");
    await page.getByLabel("End time").fill("10:00");
    await page.getByLabel("Start time").fill("12:00");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Choose today or a future date.")).toBeVisible();
    await expect(page.getByText("The end time must be later than the start time.")).toBeVisible();
    await expect(page.getByText(/Drop a pin on the public distribution point/)).toBeVisible();
    // Typing an invalid coordinate does not set a pin.
    await page.locator('input[name="latitude"]').fill("123");
    await page.locator('input[name="longitude"]').fill("73");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/Drop a pin on the public distribution point/)).toBeVisible();
    await signOut(page);
  });
});
