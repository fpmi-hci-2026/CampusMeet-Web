import { expect, STORAGE, test } from "../../fixtures/test";
import { EventPage, ManageEventPage, NewEventPage } from "../../pages";

/** Разграничение прав: элементы и маршруты кабинета организатора, в том числе прямой переход по URL. */
test.describe("Права участника", { tag: "@access" }, () => {
  test.use({ storageState: STORAGE.attendee });

  test("TC-33 у участника нет ссылки «Кабинет» и кнопки управления мероприятием", async ({ page }) => {
    const event = await new EventPage(page, "ev-hackathon-2026").open();

    await expect(event.header.profileLink).toBeVisible();
    await expect(event.header.organizerLink).toHaveCount(0);
    await expect(event.manageLink).toHaveCount(0);
  });

  test("TC-34 прямой переход участника на /organizer — отказ в доступе", async ({ dashboard }) => {
    await dashboard.open();

    await expect(dashboard.restricted).toBeVisible();
    await expect(dashboard.createLink).toHaveCount(0);
    await expect(dashboard.table).toHaveCount(0);
  });

  test("TC-35 прямой переход участника на управление и создание мероприятия — отказ", async ({ page }) => {
    const manage = await new ManageEventPage(page, "ev-hackathon-2026").open();
    await expect(manage.restricted).toBeVisible();
    await expect(manage.form.submitButton).toHaveCount(0);

    const create = await new NewEventPage(page).open();
    await expect(create.main.getByText("Этот раздел доступен только организаторам мероприятий.")).toBeVisible();
    await expect(create.form.submitButton).toHaveCount(0);
  });
});

test.describe("Права гостя и организатора", { tag: "@access" }, () => {
  test("TC-36 гость на /organizer видит приглашение войти", async ({ dashboard, page }) => {
    await dashboard.open();

    await expect(dashboard.signInPrompt).toBeVisible();
    await dashboard.main.getByRole("link", { name: "Войти" }).click();
    await expect(page).toHaveURL(/\/login\?next=%2Forganizer$/);
  });

  test.describe(() => {
    test.use({ storageState: STORAGE.organizer });

    test("TC-37 организатор видит «Кабинет», таблицу своих мероприятий и кнопку управления", { tag: "@smoke" }, async ({ page, dashboard }) => {
      const event = await new EventPage(page, "ev-hackathon-2026").open();
      await expect(event.manageLink).toBeVisible();

      await event.header.openOrganizer();
      await expect(dashboard.heading).toHaveText("Кабинет организатора");
      await expect(dashboard.eventLink("BSU Winter AI Hackathon")).toBeVisible();
    });
  });
});
