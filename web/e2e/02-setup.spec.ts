import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";

import { assertNoOverflow, login, watchConsole, watchCsp } from "./helpers";

test("setup asks once and starts the measure", async ({ page }) => {
  const consoleErrors = watchConsole(page);
  await watchCsp(page);

  await login(page);
  await expect(page).toHaveURL(/\/setup$/);

  await page.getByRole("radio", { name: "I know how many weeks and days" }).click();
  await page.getByLabel("Weeks", { exact: true }).fill("12");
  await page.getByLabel("Days", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Start the measure" }).click();

  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/12/i);
  await assertNoOverflow(page);

  expect(consoleErrors.errors).toEqual([]);

  mkdirSync("../docs/screenshots", { recursive: true });
  await page.screenshot({ path: "../docs/screenshots/phone-light-today.png", fullPage: true });
});
