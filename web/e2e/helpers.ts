import { expect, type Page } from "@playwright/test";

export const PASSWORD = "correct horse battery staple";

export type ErrorSink = { errors: string[] };

export function watchConsole(page: Page): ErrorSink {
  const sink: ErrorSink = { errors: [] };

  page.on("console", (message) => {
    if (message.type() === "error") {
      sink.errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    sink.errors.push(String(error));
  });

  return sink;
}

export async function watchCsp(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];

    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);

      if (document.documentElement !== null) {
        document.documentElement.dataset.cspViolations = seen.join("\n");
      }
    });
  });
}

export async function cspViolations(page: Page): Promise<string[]> {
  const raw = await page.evaluate(() => document.documentElement.dataset.cspViolations ?? "");

  return raw.split("\n").filter((line) => line !== "");
}

export async function login(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Open Sembilan" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

export async function assertNoOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );

  expect(overflow, `horizontal overflow at ${page.url()}`).toBe(false);
}

export async function fillEmptyDates(page: Page, value = "2026-12-11"): Promise<void> {
  const inputs = page.locator('input[type="date"]');

  for (const input of await inputs.all()) {
    if ((await input.inputValue()) === "") {
      await input.fill(value);
    }
  }
}

export async function submitForm(page: Page): Promise<void> {
  await page.locator('form button[type="submit"]').first().click();
}

export async function resultText(page: Page): Promise<string> {
  const region = page.locator('main div[aria-live="polite"]');

  await expect(region.locator("section, table").first()).toBeVisible();

  return region.innerText();
}

export async function setDueDate(page: Page, days: number): Promise<string> {
  const due = formatOffset(days);

  await page.getByRole("radio", { name: "I know the due date" }).click();
  await page.locator('input[name="dueDate"]').fill(due);
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/settings") && response.request().method() === "PUT",
    ),
    page.getByRole("button", { name: "Update due date" }).click(),
  ]);

  return due;
}

export function formatOffset(days: number): string {
  const date = new Date();

  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

export async function setTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  await page.addInitScript((value: string) => {
    localStorage.setItem("sembilan-theme", value);
  }, theme);
}
