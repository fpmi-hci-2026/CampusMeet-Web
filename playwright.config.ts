import { defineConfig, devices } from "@playwright/test";

// E2E against a running API (default http://127.0.0.1:8000) and `next start` on :3000.
export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", locale: "ru-RU", trace: "retain-on-failure" },
  projects: [
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
    // Safari engine; run via e2e/compose.webkit.yaml where host libraries are missing.
    ...(process.env.WEBKIT ? [{ name: "webkit-iphone", use: { ...devices["iPhone 15 Pro"] } }] : []),
  ],
  webServer: process.env.E2E_NO_SERVER
    ? undefined
    : { command: "npm run start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 60_000 },
});
