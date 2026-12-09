import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, STORAGE, test } from "../../fixtures/test";
import { EventPage } from "../../pages";

/**
 * Автоматическая проверка доступности: axe-core по правилам WCAG 2.1 A/AA на ключевых экранах.
 * Отчёт axe прикладывается к тесту (вложение в HTML/Allure), в сообщении — правило и элементы.
 */
async function audit(page: Page, name: string, parts?: string[]) {
  const axe = () => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  const violations = [];
  // Части проверяются по очереди: axe нельзя запускать параллельно на одной странице.
  for (const part of parts ?? [null]) violations.push(...(await (part ? axe().include(part) : axe()).analyze()).violations);
  await test.info().attach(`axe-${name}.json`, { body: JSON.stringify(violations, null, 2), contentType: "application/json" });
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

/**
 * Firefox Nightly 159 (сборка Playwright 1.65) в Linux-контейнере падает («Page crashed»), когда axe
 * обходит блок «Подключить своего ИИ-агента» целиком; каждая его часть по отдельности проверяется
 * без сбоя, в Chromium и WebKit сбоя нет. Для Firefox страница проверяется по частям — тот же DOM.
 */
const ASSISTANT_PARTS = ["body > a", "header", "main .page-head", "section[aria-label='Чат с ассистентом']", "#agent-title", "#agent-title ~ p", "#agent-title ~ ol", "[role=tablist][aria-label='Клиент']", "#agent-config", "nav[aria-label='Навигация по разделам']"];

test.describe("Доступность WCAG 2.1 AA (axe-core)", { tag: "@a11y" }, () => {
  test("A11Y-01 афиша", async ({ catalogue, page }) => {
    await catalogue.open();
    await expect(catalogue.events.first()).toBeVisible();
    expect(await audit(page, "catalogue")).toEqual([]);
  });

  test("A11Y-02 страница мероприятия", async ({ page }) => {
    const event = await new EventPage(page, "ev-hackathon-2026").open();
    await expect(event.heading).toBeVisible();
    expect(await audit(page, "event")).toEqual([]);
  });

  test("A11Y-03 форма входа и форма регистрации с ошибками", async ({ loginPage, registerPage, page }) => {
    await loginPage.open();
    expect(await audit(page, "login")).toEqual([]);

    await registerPage.open();
    await registerPage.submit();
    await expect(registerPage.email).toHaveAttribute("aria-invalid", "true");
    expect(await audit(page, "register-errors")).toEqual([]);
  });

  test("A11Y-04 ассистент и страница 404", async ({ assistant, notFound, page, browserName }) => {
    await assistant.open();
    await expect(assistant.input).toBeVisible();
    if (browserName === "firefox") test.info().annotations.push({ type: "issue", description: "Firefox: axe по частям страницы (сбой браузера на целой странице)" });
    expect(await audit(page, "assistant", browserName === "firefox" ? ASSISTANT_PARTS : undefined)).toEqual([]);

    await notFound.open();
    expect(await audit(page, "not-found")).toEqual([]);
  });

  test("A11Y-05 билеты пользователя", async ({ signedInUser, ticketsPage, page }) => {
    await ticketsPage.open();
    await expect(ticketsPage.header.profileLink).toContainText(signedInUser.fullName.split(" ")[0]);
    await expect(ticketsPage.emptyUpcoming).toBeVisible();
    expect(await audit(page, "tickets")).toEqual([]);
  });

  test.describe(() => {
    test.use({ storageState: STORAGE.organizer });

    test("A11Y-06 кабинет организатора и форма мероприятия", async ({ dashboard, newEventPage, page }) => {
      await dashboard.open();
      await expect(dashboard.table).toBeVisible();
      expect(await audit(page, "organizer")).toEqual([]);

      await newEventPage.open();
      await expect(newEventPage.form.title).toBeVisible();
      expect(await audit(page, "event-form")).toEqual([]);
    });
  });

  test.describe("телефон 375×812", () => {
    test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

    test("A11Y-07 афиша и билеты в мобильной раскладке (нижняя панель, иконки без подписей)", async ({ signedInUser, catalogue, ticketsPage, page }) => {
      await catalogue.open();
      await expect(catalogue.bottomNav.root).toBeVisible();
      expect(await audit(page, "catalogue-mobile")).toEqual([]);

      await ticketsPage.open();
      // Имя пользователя входит в доступное имя ссылки профиля (BUG-07); getByRole сравнивает подстроку без RegExp.
      const firstName = signedInUser.fullName.split(" ")[0];
      await expect(ticketsPage.header.profileLink.and(page.getByRole("link", { name: firstName }))).toBeVisible();
      expect(await audit(page, "tickets-mobile")).toEqual([]);
    });
  });
});
