import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { test as setup, expect } from "@playwright/test";
import { env } from "../config/env";
import { ApiClient } from "../fixtures/api-client";
import { STORAGE } from "../fixtures/test";

/**
 * Переиспользование сессии: один вход по API на прогон для каждой роли,
 * результат — storageState с токенами в localStorage (так хранит их веб-клиент).
 * UI-тесты подключают файл через test.use({ storageState }) и не тратят время на форму входа.
 *
 * Важно: эти сессии общие для всех воркеров, поэтому тесты, которые выходят из аккаунта
 * или меняют пароль, работают со своей сессией (fixture freshUser), иначе общая сессия
 * отзывается и соседние тесты становятся нестабильными (см. раздел flaky в отчёте).
 */
for (const role of ["attendee", "organizer"] as const) {
  setup(`вход ${role} и сохранение storageState`, async ({ request }) => {
    const { email, password } = env[role];
    const session = await new ApiClient(request).login(email, password);
    expect(session.user.email).toBe(email);

    const state = {
      cookies: [],
      origins: [
        {
          origin: new URL(env.baseURL).origin,
          localStorage: [
            { name: "cm.access", value: session.access_token },
            { name: "cm.refresh", value: session.refresh_token },
            { name: "cm.user", value: JSON.stringify(session.user) },
          ],
        },
      ],
    };
    await mkdir(path.dirname(STORAGE[role]), { recursive: true });
    await writeFile(STORAGE[role], JSON.stringify(state, null, 2));
  });
}
