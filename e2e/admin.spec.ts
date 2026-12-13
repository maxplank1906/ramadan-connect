import { expect, test } from "@playwright/test";
import { signIn, signOut, watchErrors } from "./helpers";

test.describe("admin console (read-only checks)", () => {
  test("every admin section loads and statistics are numeric", async ({ page }) => {
    const watcher = watchErrors(page);
    await signIn(page, "admin");
    await page.goto("/admin");
    for (const label of ["Registered users", "Verified organizers", "Campaigns awaiting approval", "Confirmed donations"]) {
      const card = page.locator("article").filter({ hasText: label }).first();
      await expect(card).toBeVisible();
      await expect(card).toContainText(/\d/);
    }
    for (const section of ["Users", "Organizer Verification", "Campaign Approvals", "Reports", "Platform Analytics", "Settings"]) {
      await page.getByRole("button", { name: section, exact: true }).first().click();
      await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    }
    await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
    expect(watcher.unexpected()).toEqual([]);
    await signOut(page);
  });

  test("rejecting a campaign requires a reason (dialog cancelled, nothing changes)", async ({ page }) => {
    await signIn(page, "admin");
    await page.goto("/admin");
    await page.getByRole("button", { name: "Campaign Approvals", exact: true }).first().click();
    const reject = page.getByRole("button", { name: "Reject" }).first();
    test.skip(!(await reject.count()), "no campaign is awaiting moderation right now");
    page.once("dialog", (dialog) => void dialog.dismiss());
    await reject.click();
    await expect(page.getByText("Add a short reason so the organizer knows what to fix.")).toBeVisible();
    await signOut(page);
  });
});
