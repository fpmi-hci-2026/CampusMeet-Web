import { defineConfig, devices, type Project } from "@playwright/test";
import { env } from "./e2e/config/env";

/**
 * CampusMeet-Web — автотесты ЛР9 (Playwright + TypeScript, Page Object Model).
 *
 * Проекты:
 *   setup            — вход демо-пользователей через API и сохранение storageState (.auth/*.json)
 *   api              — интеграционные тесты REST API (Playwright request), без браузера
 *   chromium/firefox — UI-, регрессионные тесты и проверки доступности на 1440×900
 *   webkit           — то же в движке Safari (WEBKIT=1; в Docker или на macOS)
 *   mobile-chromium  — сценарии с тегом @mobile на 375×812
 *   visual           — визуальная регрессия; эталоны сняты в Linux-контейнере Playwright,
 *                      поэтому проект включается только в Linux (CI, Docker) или при VISUAL=1
 */
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 375, height: 812 };
const AUTH_DEPS = ["setup"];
const UI_SPECS = /specs\/(ui|regression|a11y)\/.*\.spec\.ts/;

const browserProjects: Project[] = [
  { name: "chromium", testMatch: UI_SPECS, dependencies: AUTH_DEPS, use: { ...devices["Desktop Chrome"], viewport: DESKTOP } },
  ...(env.firefox
    ? [{ name: "firefox", testMatch: UI_SPECS, dependencies: AUTH_DEPS, use: { ...devices["Desktop Firefox"], viewport: DESKTOP } }]
    : []),
  ...(env.webkit
    ? [{ name: "webkit", testMatch: UI_SPECS, dependencies: AUTH_DEPS, use: { ...devices["Desktop Safari"], viewport: DESKTOP } }]
    : []),
  {
    name: "mobile-chromium",
    testMatch: /specs\/ui\/.*\.spec\.ts/,
    grep: /@mobile/,
    dependencies: AUTH_DEPS,
    use: { ...devices["Pixel 7"], viewport: MOBILE },
  },
];

const visualProjects: Project[] =
  process.platform === "linux" || process.env.VISUAL === "1"
    ? [
        { name: "visual-desktop", testMatch: /specs\/visual\/.*\.spec\.ts/, dependencies: AUTH_DEPS, use: { ...devices["Desktop Chrome"], viewport: DESKTOP } },
        { name: "visual-mobile", testMatch: /specs\/visual\/.*\.spec\.ts/, dependencies: AUTH_DEPS, use: { ...devices["Pixel 7"], viewport: MOBILE } },
      ]
    : [];

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  snapshotPathTemplate: "{testDir}/specs/visual/__screenshots__/{projectName}/{arg}{ext}",
  timeout: env.timeouts.test,
  expect: {
    timeout: env.timeouts.expect,
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide", scale: "css" },
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: env.retries,
  workers: env.workers,
  reporter: [
    [process.env.CI ? "github" : "list"],
    // blob — для объединения отчётов параллельных заданий матрицы CI (npx playwright merge-reports).
    ...(process.env.CI ? [["blob", { outputDir: "blob-report" }] as const] : []),
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["junit", { outputFile: "reports/junit.xml" }],
    [
      "allure-playwright",
      {
        resultsDir: "allure-results",
        environmentInfo: { profile: env.profile, baseURL: env.baseURL, apiURL: env.apiURL, node: process.version },
        categories: [
          { name: "Дефект продукта (assertion)", matchedStatuses: ["failed"], messageRegex: ".*(expect|toHave|toBe|toContain|toEqual).*" },
          { name: "Таймаут ожидания / нестабильность", matchedStatuses: ["failed", "broken"], messageRegex: ".*(Timeout|timeout|exceeded).*" },
          { name: "Окружение недоступно (API/Web)", matchedStatuses: ["failed", "broken"], messageRegex: ".*(ECONNREFUSED|net::ERR|Failed to launch|503|502).*" },
          { name: "Визуальная регрессия", matchedStatuses: ["failed"], messageRegex: ".*(Screenshot comparison|toHaveScreenshot).*" },
          { name: "Пропущенные тесты", matchedStatuses: ["skipped"] },
        ],
      },
    ],
  ],
  use: {
    baseURL: env.baseURL,
    locale: "ru-RU",
    timezoneId: "Europe/Minsk",
    actionTimeout: env.timeouts.action,
    navigationTimeout: env.timeouts.navigation,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /setup\/.*\.setup\.ts/ },
    { name: "api", testMatch: /specs\/api\/.*\.spec\.ts/ },
    ...browserProjects,
    ...visualProjects,
  ],
  webServer: env.startWebServer
    ? { command: "npm run start", url: env.baseURL, reuseExistingServer: true, timeout: 120_000 }
    : undefined,
});
