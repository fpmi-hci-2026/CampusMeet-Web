import { expect, STORAGE, test } from "../../fixtures/test";
import { EventPage, TicketsPage } from "../../pages";

/**
 * Навигация и адаптивность: телефон 375×812 — нижняя панель вкладок, десктоп 1440×900 — меню в шапке.
 * Вьюпорт задаётся в тесте явно, поэтому проверки одинаковы в Chromium, Firefox и WebKit.
 */
test.describe("Мобильная навигация 375×812", { tag: ["@responsive", "@mobile"] }, () => {
  test.use({ viewport: { width: 375, height: 812 }, storageState: STORAGE.attendee });

  test("TC-43 нижняя панель видна, меню шапки скрыто", async ({ catalogue }) => {
    await catalogue.open();

    await expect(catalogue.bottomNav.root).toBeVisible();
    await expect(catalogue.header.nav).toBeHidden();
    await expect(catalogue.bottomNav.tab("Афиша")).toHaveAttribute("aria-current", "page");
  });

  test("TC-44 переход по вкладкам нижней панели и активная вкладка", async ({ catalogue, page }) => {
    await catalogue.open();
    await catalogue.bottomNav.goTo("Билеты");

    const tickets = new TicketsPage(page);
    await expect(page).toHaveURL(/\/tickets$/);
    await expect(tickets.heading).toHaveText("Мои билеты");
    await expect(tickets.bottomNav.tab("Билеты")).toHaveAttribute("aria-current", "page");
    await expect(tickets.bottomNav.tab("Афиша")).not.toHaveAttribute("aria-current");

    await tickets.bottomNav.goTo("Программа");
    await expect(page).toHaveURL(/\/schedule$/);
  });

  test("TC-45 нет горизонтальной прокрутки и тач-цели вкладок не меньше 44 px", async ({ catalogue, page }) => {
    for (const target of [catalogue, new EventPage(page, "ev-data-meetup-2027")]) {
      await target.open();
      await expect(target.heading).toBeVisible();
      expect(await target.horizontalOverflow()).toBeLessThanOrEqual(0);
    }
    for (const section of ["Афиша", "Программа", "Билеты", "Ассистент"] as const) {
      const box = await catalogue.bottomNav.tab(section).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("Десктопная навигация 1440×900", { tag: "@responsive" }, () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("TC-46 меню в шапке видно, нижняя панель скрыта, переходы работают", async ({ catalogue, page }) => {
    await catalogue.open();

    await expect(catalogue.header.nav).toBeVisible();
    await expect(catalogue.bottomNav.root).toBeHidden();

    await catalogue.header.goTo("Ассистент");
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(catalogue.header.sectionLink("Ассистент")).toHaveAttribute("aria-current", "page");
    await catalogue.header.homeLink.click();
    await expect(catalogue.heading).toHaveText("Афиша ФПМИ");
  });
});
