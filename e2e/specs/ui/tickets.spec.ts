import { newUser } from "../../data/factories";
import { expect, test, applySession } from "../../fixtures/test";
import { EventPage } from "../../pages";

/**
 * US-01 / FR-M-02 «Регистрация в 1 клик», US-02 / FR-M-03 «QR-билет», US-06 / FR-W-04 «Квота и лист ожидания» (ЛР3).
 * Каждый тест работает с новым пользователем и, где нужно, со своим мероприятием —
 * параллельные прогоны в разных браузерах не делят места и билеты.
 */
test.describe("Запись и билеты", { tag: "@tickets" }, () => {
  test("TC-47 запись → QR-билет → отмена", { tag: ["@smoke", "@mobile"] }, async ({ signedInUser, createEvent, page, api }) => {
    const event = await createEvent();
    const eventPage = await new EventPage(page, event.id).open();

    await eventPage.register();
    await expect(eventPage.registeredStatus).toBeVisible();
    await expect(eventPage.feedback).toContainText("Готово, место за вами");

    const tickets = await eventPage.openTicket();
    await expect(tickets.qrCode(event.title)).toBeVisible();
    await expect(tickets.ticket(event.title)).toContainText("Место подтверждено");

    await tickets.cancel(event.title);
    await expect(tickets.notice).toContainText(`Запись на «${event.title}» отменена.`);
    const [ticket] = await api.myTickets(signedInUser.session.access_token);
    expect(ticket.status).toBe("cancelled");
  });

  test("TC-48 мест нет — запись в лист ожидания с позицией в очереди", async ({ signedInUser, createEvent, api, page }) => {
    const event = await createEvent({ capacity_limit: 1 });
    const other = newUser();
    const otherSession = await api.signUp(other.fullName, other.email, other.password);
    await api.registerFor(otherSession.access_token, event.id); // занимаем единственное место через API

    const eventPage = await new EventPage(page, event.id).open();
    await expect(eventPage.registerButton).toHaveCount(0);
    await eventPage.joinWaitlist();

    await expect(eventPage.waitlistedStatus).toBeVisible();
    await expect(eventPage.leaveQueueButton).toBeVisible();
    const [ticket] = await api.myTickets(signedInUser.session.access_token);
    expect(ticket.status).toBe("waitlisted");
  });

  test("TC-49 освобождение места автоматически переводит из очереди в участники", async ({ freshUser, createEvent, api, context, page }) => {
    const event = await createEvent({ capacity_limit: 1 });
    const holder = newUser();
    const holderSession = await api.signUp(holder.fullName, holder.email, holder.password);
    const held = await api.registerFor(holderSession.access_token, event.id);
    await api.registerFor(freshUser.session.access_token, event.id);

    await api.cancelTicket(holderSession.access_token, held.id); // место освобождается
    await applySession(context, freshUser.session);
    const eventPage = await new EventPage(page, event.id).open();

    await expect(eventPage.registeredStatus).toBeVisible();
    await expect(eventPage.waitlistedStatus).toHaveCount(0);
  });

  test("TC-50 гость видит «Войти и записаться» вместо записи", async ({ page }) => {
    const eventPage = await new EventPage(page, "ev-ux-workshop-2026").open();

    await expect(eventPage.loginToRegister).toBeVisible();
    await expect(eventPage.registerButton).toHaveCount(0);
    await eventPage.loginToRegister.click();
    await expect(page).toHaveURL(/\/login\?next=\/events\/ev-ux-workshop-2026$/);
  });
});

test.describe("Ассистент", { tag: "@assistant" }, () => {
  test("TC-51 подсказка «Найди хакатон» возвращает карточку из афиши", async ({ assistant, api }) => {
    // Ассистент показывает только предстоящие события, а даты сида стареют — берём ожидаемую карточку из афиши.
    const response = await api.get("/events", undefined, { event_type: "hackathon", upcoming: true });
    const [first] = (await response.json()).items as { title: string }[];
    test.skip(!first, "в афише не осталось предстоящих хакатонов");

    await assistant.open();
    await assistant.useSuggestion("Найди хакатон");

    await expect(assistant.history.getByRole("link", { name: first.title })).toBeVisible();
  });
});
