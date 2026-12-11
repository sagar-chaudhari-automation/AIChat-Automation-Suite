import { defineConfig, devices } from "@playwright/test";

const externallyHosted = Boolean(process.env.PLAYWRIGHT_BASE_URL);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5173";
const apiBaseURL = process.env.API_BASE_URL ?? "http://127.0.0.1:3001";
const slowMo = Number(process.env.PLAYWRIGHT_SLOW_MO ?? "0");

if (!Number.isFinite(slowMo) || slowMo < 0) {
  throw new Error("PLAYWRIGHT_SLOW_MO must be a non-negative number of milliseconds.");
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["allure-playwright", { resultsDir: "allure-results" }],
  ],
  outputDir: "test-results",
  use: {
    baseURL,
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    launchOptions: { slowMo },
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  ...(externallyHosted
    ? {}
    : {
        webServer: [
          {
            command: "npm run dev:backend",
            url: `${apiBaseURL}/health`,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
          },
          {
            command: "npm run dev:frontend",
            url: baseURL,
            reuseExistingServer: !process.env.CI,
            timeout: 60_000,
            env: { VITE_API_TIMEOUT_MS: "60000" },
          },
        ],
      }),
});
