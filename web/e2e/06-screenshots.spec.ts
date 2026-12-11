import { test } from "@playwright/test";
import { mkdirSync } from "node:fs";

import { fillEmptyDates, login, resultText, setTheme, submitForm } from "./helpers";

const slugs = [
  "ovulation-calculator",
  "conception-calculator",
  "pregnancy-due-date-calculator",
  "ivf-due-date-calculator",
  "crl-calculator",
  "pregnancy-week-calculator",
  "pregnancy-date-lookup",
  "pregnancy-weeks-to-months",
  "baby-size-by-week",
  "pregnancy-milestone-timeline",
  "pregnancy-bmi-calculator",
  "pregnancy-weight-gain-calculator",
] as const;

test("capture the documented screens", async ({ page }) => {
  test.setTimeout(240_000);
  mkdirSync("../docs/screenshots", { recursive: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await page.screenshot({ path: "../docs/screenshots/phone-light-login.png", fullPage: true });

  await login(page);
  await page.request.put("/api/settings", { data: { mode: "weeks", weeks: 12, days: 0 } });
  await page.goto("/");
  await page.screenshot({ path: "../docs/screenshots/phone-light-today.png", fullPage: true });

  await page.goto("/timeline");
  await page.screenshot({ path: "../docs/screenshots/phone-light-timeline.png", fullPage: true });

  for (const slug of slugs) {
    await page.goto(`/tools/${slug}`);
    await fillEmptyDates(page);
    await submitForm(page);
    await resultText(page);
    await page.screenshot({
      path: `../docs/screenshots/phone-light-${slug}.png`,
      fullPage: true,
    });
  }

  await page.goto("/settings");
  await page.screenshot({ path: "../docs/screenshots/phone-light-settings.png", fullPage: true });

  await page.goto("/missing-page");
  await page.screenshot({ path: "../docs/screenshots/phone-light-404.png", fullPage: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.screenshot({ path: "../docs/screenshots/desktop-light-today.png", fullPage: true });
  await page.goto("/timeline");
  await page.screenshot({
    path: "../docs/screenshots/desktop-light-timeline.png",
    fullPage: true,
  });

  const dark = await page.context().newPage();
  await setTheme(dark, "dark");
  await dark.setViewportSize({ width: 390, height: 844 });
  await dark.goto("/");
  await dark.screenshot({ path: "../docs/screenshots/phone-dark-today.png", fullPage: true });
  await dark.close();
});
