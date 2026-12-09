import { expect, STORAGE, test } from "../../fixtures/test";

/**
 * Состояния интерфейса: загрузка, пустой список, ошибка сервера, 404.
 * Клиентские разделы (билеты, кабинет) грузят данные из браузера, поэтому задержку и сбой API
 * можно смоделировать перехватом запроса (page.route) без изменения сервера.
 */
test.describe("Состояния интерфейса", { tag: "@states" }, () => {
  test("TC-38 индикатор загрузки билетов виден, пока API не ответил", async ({ signedInUser, ticketsPage, page }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/v1/me/tickets*", async (route) => {
      await gate; // держим ответ, пока тест не проверит индикатор
      await route.continue();
    });

    await ticketsPage.open();
    await expect(ticketsPage.loading).toBeVisible();
    release();
    await expect(ticketsPage.loading).toBeHidden();
    await expect(ticketsPage.emptyUpcoming).toBeVisible();
    await expect(ticketsPage.header.profileLink).toContainText(signedInUser.fullName.split(" ")[0]);
  });

  test("TC-39 пустой список билетов у нового пользователя", { tag: "@mobile" }, async ({ signedInUser, ticketsPage }) => {
    await ticketsPage.open();

    await expect(ticketsPage.upcomingTab).toHaveText("Предстоящие (0)");
    await expect(ticketsPage.emptyUpcoming).toBeVisible();
    await expect(ticketsPage.main.getByRole("link", { name: "Выбрать мероприятие" })).toBeVisible();
    await expect(ticketsPage.header.profileLink).toContainText(signedInUser.fullName.split(" ")[0]);
  });

  test("TC-40 ошибка сервера при загрузке билетов — сообщение вместо списка", async ({ signedInUser, ticketsPage, page }) => {
    await page.route("**/api/v1/me/tickets*", (route) =>
      route.fulfill({ status: 500, json: { status: 500, code: "INTERNAL", message: "Внутренняя ошибка сервера" } }),
    );

    await ticketsPage.open();

    await expect(ticketsPage.errorAlert).toHaveText("Не удалось загрузить билеты: Внутренняя ошибка сервера");
    await expect(ticketsPage.tickets).toHaveCount(0);
    await expect(ticketsPage.header.profileLink).toContainText(signedInUser.fullName.split(" ")[0]);
  });

  test("TC-41 несуществующее мероприятие — страница 404 со ссылкой на афишу", async ({ notFound, page }) => {
    const response = await page.goto(notFound.path);

    expect(response?.status()).toBe(404);
    await expect(notFound.heading).toHaveText("Страница не найдена");
    await notFound.toCatalogue.click();
    await expect(page).toHaveURL(/\/$/);
  });

  test.describe(() => {
    test.use({ storageState: STORAGE.organizer });

    test("TC-42 кабинет организатора: сбой API — сообщение вместо таблицы", async ({ dashboard, page }) => {
      await page.route("**/api/v1/me/events", (route) => route.fulfill({ status: 503, json: { status: 503, code: "UNAVAILABLE", message: "Сервис временно недоступен" } }));

      await dashboard.open();

      await expect(dashboard.errorAlert).toHaveText("Не удалось загрузить мероприятия: Сервис временно недоступен");
      await expect(dashboard.table).toHaveCount(0);
    });
  });
});
