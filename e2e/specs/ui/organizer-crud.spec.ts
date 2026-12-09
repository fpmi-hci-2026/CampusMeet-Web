import { eventPayload, futureIso, uid } from "../../data/factories";
import { expect, STORAGE, test } from "../../fixtures/test";
import { CataloguePage, ManageEventPage, localInput } from "../../pages";

/**
 * US-05 / FR-W-01 «Карточка мероприятия», FR-W-05 «Программа» (ЛР3): создание → список → редактирование → удаление.
 * Гибридный подход: UI выполняет действие, API готовит предусловия и проверяет постусловия
 * (версия, статус, удаление) — так проверки состояния не зависят от кеша страниц.
 */
test.describe("Кабинет организатора: CRUD мероприятия", { tag: "@crud" }, () => {
  test.use({ storageState: STORAGE.organizer });

  test("TC-27 создание черновика через форму и появление в таблице кабинета", { tag: "@smoke" }, async ({ dashboard, api, organizerSession }) => {
    const title = `UI-создание ${uid()}`;
    await dashboard.open();
    const form = await dashboard.startCreating();
    const manage = await form.create({ title, type: "Воркшоп", start: localInput(25, 15), end: localInput(25, 17), capacity: "30", tags: "e2e, design" });

    try {
      await expect(manage.heading).toHaveText(title);
      await expect(manage.subtitle).toContainText("Черновик");
      await expect(manage.subtitle).toContainText("версия 1");

      await dashboard.open();
      await expect(dashboard.eventLink(title)).toBeVisible();
      await expect(dashboard.rows.filter({ hasText: title })).toContainText("Черновик");

      const saved = await api.event(manage.eventId, organizerSession.access_token);
      expect(saved).toMatchObject({ title, status: "draft", event_type: "workshop", capacity_limit: 30, tags: ["design", "e2e"] });
    } finally {
      await api.removeEvent(organizerSession.access_token, manage.eventId, eventPayload());
    }
  });

  test("TC-28 редактирование: новое название сохраняется, версия растёт", async ({ createEvent, api, organizerSession, page }) => {
    const event = await createEvent({ status: "draft" });
    const manage = await new ManageEventPage(page, event.id).open();
    const renamed = `${event.title} (изменено)`;

    await manage.save({ title: renamed });

    await expect(manage.form.savedNotice).toBeVisible();
    await expect(manage.heading).toHaveText(renamed);
    await expect(manage.subtitle).toContainText("версия 2");
    expect(await api.event(event.id, organizerSession.access_token)).toMatchObject({ title: renamed, version: 2 });
  });

  test("TC-29 публикация: смена статуса делает мероприятие видимым в афише", async ({ createEvent, page }) => {
    const word = uid("Публикация");
    const event = await createEvent({ status: "draft", title: `Черновик ${word}` });
    const catalogue = new CataloguePage(page);

    await catalogue.open(`?q=${word}`);
    await expect(catalogue.emptyState).toBeVisible();

    const manage = await new ManageEventPage(page, event.id).open();
    await manage.save({ status: "Регистрация открыта" });
    await expect(manage.form.savedNotice).toBeVisible();

    // Афиша рендерится на сервере с ISR-кешем 15 с: тот же URL мог бы вернуть закешированную
    // пустую выдачу, поэтому проверяем по другому адресу (добавлен фильтр формата).
    await catalogue.open(`?q=${word}&type=meetup`);
    await expect(catalogue.eventTitles).toHaveText([event.title]);
  });

  test("TC-30 удаление черновика с подтверждением", async ({ createEvent, api, organizerSession, page }) => {
    const event = await createEvent({ status: "draft" });
    const manage = await new ManageEventPage(page, event.id).open();

    await manage.deleteDraftButton.click();
    await expect(manage.dialog.root).toBeVisible();
    await manage.dialog.dismiss();
    await expect(manage.dialog.root).toBeHidden();

    const dashboard = await manage.deleteDraft();
    await expect(dashboard.heading).toHaveText("Кабинет организатора");
    await expect(dashboard.eventLink(event.title)).toHaveCount(0);
    expect((await api.get(`/events/${event.id}`, organizerSession.access_token)).status()).toBe(404);
  });

  test("TC-31 опубликованное мероприятие удалить нельзя — кнопки нет", async ({ createEvent, page }) => {
    const event = await createEvent({ status: "registration_open" });
    const manage = await new ManageEventPage(page, event.id).open();

    await expect(manage.heading).toHaveText(event.title);
    await expect(manage.deleteDraftButton).toHaveCount(0);
  });

  test("TC-32 программа мероприятия: добавление пункта", async ({ createEvent, page }) => {
    const event = await createEvent({ status: "draft", start_time: futureIso(30, 14), end_time: futureIso(30, 16) });
    const manage = await new ManageEventPage(page, event.id).open();

    await manage.openTab("Программа");
    await expect(manage.main.getByText("В программе пока нет пунктов.")).toBeVisible();
    // 14:00–16:00 UTC = 17:00–19:00 по Минску (timezoneId в конфиге Playwright)
    await manage.addSession("Открытие и знакомство", "ауд. 512", { start: localInput(30, 17), end: localInput(30, 18) });

    await expect(manage.main.getByText("Программа сохранена")).toBeVisible();
    await expect(manage.sessionField(1, "Название")).toHaveValue("Открытие и знакомство");
  });
});
