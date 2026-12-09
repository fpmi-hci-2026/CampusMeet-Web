import { expect, test } from "../../fixtures/test";
import { EventPage } from "../../pages";

/**
 * Визуальная регрессия: сравнение со скриншотами-эталонами (toHaveScreenshot, допуск 1 % пикселей).
 * Эталоны сняты в контейнере mcr.microsoft.com/playwright (Linux, те же шрифты, что в CI):
 *   npm run e2e:visual:update   — обновить эталоны в Docker
 * Динамические части (заполненность мест, даты «через N дней») закрываются маской.
 */
test.describe("Визуальная регрессия", { tag: "@visual" }, () => {
  test.use({ colorScheme: "light", reducedMotion: "reduce" });

  test("VIS-01 форма входа", async ({ loginPage, page }) => {
    await loginPage.open();
    await expect(loginPage.heading).toBeVisible();
    await expect(page).toHaveScreenshot("login.png", { fullPage: true });
  });

  test("VIS-02 форма регистрации с ошибками валидации", async ({ registerPage, page }) => {
    await registerPage.open();
    await registerPage.submit();
    await expect(registerPage.email).toHaveAttribute("aria-invalid", "true");
    await page.locator(":focus").blur();
    await expect(page).toHaveScreenshot("register-errors.png", { fullPage: true });
  });

  test("VIS-03 страница 404", async ({ notFound, page }) => {
    await notFound.open();
    await expect(notFound.heading).toBeVisible();
    await expect(page).toHaveScreenshot("not-found.png");
  });

  test("VIS-04 карточка мероприятия (демо-данные)", async ({ page }) => {
    const event = await new EventPage(page, "ev-career-day-2027").open();
    await expect(event.heading).toBeVisible();
    await expect(event.loginToRegister).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot("event-career-day.png", {
      mask: [event.registrationPanel.getByRole("meter").or(event.registrationPanel.getByText(/мест|Свободно|Осталось/))],
    });
  });

  test("VIS-05 пустое состояние афиши", async ({ catalogue, page }) => {
    await catalogue.open("?q=визуальный-тест-без-совпадений");
    await expect(catalogue.emptyState).toBeVisible();
    await expect(page).toHaveScreenshot("catalogue-empty.png");
  });
});
