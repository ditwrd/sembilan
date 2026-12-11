import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 18088);

export default defineConfig({
  testDir: "./e2e",
  outputDir: process.env.PW_OUTPUT_DIR ?? "test-results",
  // The screenshot capture writes docs assets; run it through e2e:shots only.
  testIgnore: process.env.E2E_SHOTS === "1" ? [] : ["**/06-screenshots.spec.ts"],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `sh -c 'D=$(mktemp -d) && APP_PASSWORD="correct horse battery staple" SESSION_SECRET="0123456789abcdef0123456789abcdef0123456789abcdef" APP_ORIGIN=http://localhost:${PORT} APP_ADDR=:${PORT} DATA_DIR=$D LOG_LEVEL=error APP_TIMEZONE=UTC ../bin/sembilan'`,
    url: `http://localhost:${PORT}/healthz`,
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
