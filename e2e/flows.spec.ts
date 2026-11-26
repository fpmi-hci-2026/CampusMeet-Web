import { expect, test } from "@playwright/test";

const API = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";

test("catalogue renders, filters by type and has no horizontal scroll", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Афиша ФПМИ" })).toBeVisible();
  await page.getByRole("radio", { name: "Хакатон" }).check();
  await expect(page).toHaveURL(/type=hackathon/);
  await expect(page.getByRole("heading", { level: 3 }).first()).toContainText(/Hackathon|CTF/);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("sign up, register for an event, see QR ticket, cancel", async ({ page }) => {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`;
  await page.goto("/register?next=/events/ev-data-meetup-2027");
  await page.getByLabel("Имя и фамилия").fill("Тест Плейрайт");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Пароль").fill("e2e-secret-2026");
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await expect(page).toHaveURL(/\/events\/ev-data-meetup-2027/);

  await page.getByRole("button", { name: "Записаться" }).click();
  await expect(page.getByText("Вы записаны")).toBeVisible();

  await page.getByRole("link", { name: "Открыть билет" }).click();
  await expect(page.getByRole("img", { name: /QR-код билета/ })).toBeVisible();

  await page.getByRole("button", { name: "Отменить запись" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Отменить запись" }).click();
  await expect(page.getByText(/отменена/)).toBeVisible();
});

test("form validation is announced next to the fields", async ({ page }) => {
  await page.goto("/register");
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Введите email в формате name@example.com")).toBeVisible();
});

test("assistant answers using catalogue data", async ({ page }) => {
  await page.goto("/assistant");
  await page.getByRole("button", { name: "Найди хакатон" }).click();
  await expect(page.getByRole("link", { name: "BSU Winter AI Hackathon" })).toBeVisible();
});

test("API is reachable for the e2e run", async ({ request }) => {
  const res = await request.get(`${API}/health`);
  expect(res.ok()).toBeTruthy();
});
