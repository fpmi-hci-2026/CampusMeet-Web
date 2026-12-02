import { env } from "../../config/env";
import { expect, STORAGE, test } from "../../fixtures/test";
import { ManageEventPage, localInput } from "../../pages";

/**
 * Регрессионные тесты на дефекты, найденные в ЛР9 (отчёты BUG-01…BUG-05 в docs/testing/defects.md).
 * Каждый тест сначала падал на исходном коде (лог «красного» прогона — в отчёте), после исправления зелёный.
 */
test.describe("Регрессия дефектов ЛР9", { tag: "@regression" }, () => {
  test("BUG-01 поиск «%» не должен возвращать всю афишу", { tag: "@bug" }, async ({ catalogue }) => {
    await catalogue.open();
    await catalogue.search("%");

    await expect(catalogue.emptyState).toBeVisible();
    await expect(catalogue.resultCount).toHaveText("Найдено: 0");
  });

  test("BUG-08 «Сбросить фильтры» сразу после поиска не возвращает старый запрос", { tag: "@bug" }, async ({ catalogue, page }) => {
    // Управляемые часы вместо sleep: отложенный поиск (350 мс) срабатывает только по runFor().
    await page.clock.install();
    await catalogue.open();
    await catalogue.search("нет-такого-мероприятия");
    await expect(catalogue.emptyState).toBeVisible();

    await catalogue.resetAllFilters();
    await expect(page).toHaveURL(`${env.baseURL}/`);
    await page.clock.runFor(1_000);

    await expect(page).toHaveURL(`${env.baseURL}/`);
    await expect(catalogue.searchBox).toHaveValue("");
    await expect(catalogue.events.first()).toBeVisible();
  });

  test("BUG-02 параметр next не уводит на внешний сайт после входа (open redirect)", { tag: "@bug" }, async ({ loginPage, freshUser, page }) => {
    // Внешний адрес перехватывается, чтобы тест не ходил в интернет даже при наличии дефекта.
    await page.route((url) => url.hostname === "example.org", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<h1>external</h1>" }));

    await loginPage.openWithNext("/\\example.org");
    await loginPage.fill(freshUser);
    await loginPage.submit();

    await expect(loginPage.header.profileLink).toBeVisible();
    await expect(page).toHaveURL(`${env.baseURL}/`);
  });

  test.describe("кабинет организатора", () => {
    test.use({ storageState: STORAGE.organizer });

    test("BUG-03 больше 10 тем: форма объясняет ошибку, а не молчит", { tag: "@bug" }, async ({ newEventPage, page }) => {
      await newEventPage.open();
      await newEventPage.fill({
        title: "Много тем",
        start: localInput(22, 10),
        end: localInput(22, 12),
        tags: "a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11",
      });
      await newEventPage.submit();

      await expect(newEventPage.form.tags).toHaveAccessibleDescription("Не больше 10 тем");
      await expect(page).toHaveURL(/\/organizer\/new$/);
    });

    test("BUG-04 после сохранения изменений показывается «Изменения сохранены»", { tag: "@bug" }, async ({ createEvent, page }) => {
      const event = await createEvent({ status: "draft" });
      const manage = await new ManageEventPage(page, event.id).open();

      await manage.save({ description: "Обновлено регрессионным тестом" });

      await expect(manage.subtitle).toContainText("версия 2");
      await expect(manage.form.savedNotice).toBeVisible();
    });

    test("BUG-05 новый пункт программы сохраняется без ручной правки времени", { tag: "@bug" }, async ({ createEvent, page }) => {
      const event = await createEvent({ status: "draft" });
      const manage = await new ManageEventPage(page, event.id).open();

      await manage.openTab("Программа");
      await manage.addSession("Приветствие", "ауд. 512");

      await expect(manage.main.getByText("Программа сохранена")).toBeVisible();
    });
  });
});
