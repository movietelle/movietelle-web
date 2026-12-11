import { defineConfig, devices } from "@playwright/test";

/**
 * Acceptance-test configuration for the production build.
 * The default playwright.config.ts is left untouched because it was already
 * present as uncommitted work when this milestone started.
 */
export default defineConfig({
  testDir: "./tests/acceptance",
  outputDir: "./artifacts/test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? "list"
    : [
        ["list"],
        [
          "html",
          { outputFolder: "artifacts/playwright-report", open: "never" },
        ],
      ],
  webServer: [
    {
      command: "npm run start --workspace=@movietelle/server",
      url: "http://localhost:3001/health",
      reuseExistingServer: !process.env.CI,
      env: {
        ...process.env,
        ACCEPTANCE_TEST_HOOKS: "true",
        CORS_ORIGIN: "http://localhost:3100",
      },
    },
    {
      command:
        "PORT=3100 NEXT_PUBLIC_API_URL=http://localhost:3001 npm run start --workspace=@movietelle/client",
      url: "http://localhost:3100",
      reuseExistingServer: !process.env.CI,
    },
  ],
  use: {
    baseURL: process.env.MOVIETELLE_BASE_URL ?? "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "en-PH",
    timezoneId: "Asia/Manila",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
