import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/**
 * Test configuration from environment files.
 *
 * Order (later wins): e2e/env/<profile>.env → e2e/.env (local, git-ignored) → real process env.
 * The profile is chosen with TEST_PROFILE=local|ci (CI sets it explicitly).
 */
const profile = process.env.TEST_PROFILE ?? (process.env.CI ? "ci" : "local");
const fromShell = { ...process.env };

for (const file of [path.join(HERE, "..", "env", `${profile}.env`), path.join(HERE, "..", ".env")]) {
  if (existsSync(file)) Object.assign(process.env, parseEnv(readFileSync(file, "utf8")));
}
// Variables exported in the shell must beat the files.
Object.assign(process.env, fromShell);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`E2E: переменная окружения ${name} не задана (профиль ${profile}, см. e2e/.env.example)`);
  return value;
}

const ms = (name: string, fallback: number) => Number(process.env[name] ?? fallback);

export const env = {
  profile,
  baseURL: required("BASE_URL").replace(/\/$/, ""),
  apiURL: required("API_URL").replace(/\/$/, ""),
  attendee: { email: required("ATTENDEE_EMAIL"), password: required("ATTENDEE_PASSWORD") },
  organizer: { email: required("ORGANIZER_EMAIL"), password: required("ORGANIZER_PASSWORD") },
  timeouts: {
    test: ms("TEST_TIMEOUT", 45_000),
    expect: ms("EXPECT_TIMEOUT", 7_000),
    action: ms("ACTION_TIMEOUT", 10_000),
    navigation: ms("NAVIGATION_TIMEOUT", 20_000),
  },
  retries: ms("RETRIES", 0),
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : undefined,
  startWebServer: process.env.START_WEB_SERVER !== "0",
  webkit: process.env.WEBKIT === "1",
  firefox: process.env.FIREFOX !== "0",
} as const;

export type Env = typeof env;
