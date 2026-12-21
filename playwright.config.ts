import { defineConfig } from "@playwright/test";

// E2E runs against a running storefront (default http://127.0.0.1:3015) with the API on :8004.
// Set E2E_BASE_URL to point elsewhere. Uses the installed Google Chrome; no browser download.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3015",
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { viewport: { width: 375, height: 800 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
});
