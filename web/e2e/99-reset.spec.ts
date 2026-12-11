import { expect, test } from "@playwright/test";

import { login } from "./helpers";

test("resetting asks for confirmation and clears the due date", async ({ page }) => {
  await login(page);
  await page.request.put("/api/settings", { data: { mode: "weeks", weeks: 12, days: 0 } });
  await page.goto("/settings");

  await page.getByRole("button", { name: "Reset pregnancy" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("alertdialog").getByRole("button", { name: "Reset" }).click();

  await page.waitForURL((url) => url.pathname === "/setup");
  await expect(page.getByRole("heading", { name: "When is the baby due?" })).toBeVisible();

  await page.goto("/");
  await expect(page).toHaveURL(/\/setup$/);
});
