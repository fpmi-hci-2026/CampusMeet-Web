import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { EventPage } from "./EventPage";

export type EventTypeLabel = "Все" | "Митап" | "Хакатон" | "Воркшоп" | "Лекция" | "Нетворкинг";
export type SortLabel = "Сначала ближайшие" | "Сначала поздние" | "Популярные";

/** Афиша: поиск, фильтры, сортировка, группы по месяцам, постраничная навигация. */
export class CataloguePage extends BasePage {
  readonly path = "/";
  readonly searchBox: Locator;
  readonly tagSelect: Locator;
  readonly sortSelect: Locator;
  readonly onlyAvailable: Locator;
  readonly showPast: Locator;
  readonly resultCount: Locator;
  readonly events: Locator;
  readonly eventTitles: Locator;
  readonly emptyState: Locator;
  readonly resetFilters: Locator;
  readonly pager: Locator;
  readonly nextPageLink: Locator;
  readonly prevPageLink: Locator;
  readonly pageIndicator: Locator;

  constructor(page: Page) {
    super(page);
    this.searchBox = this.main.getByRole("searchbox", { name: "Поиск по мероприятиям" });
    this.tagSelect = this.main.getByLabel("Тема", { exact: true });
    this.sortSelect = this.main.getByLabel("Порядок", { exact: true });
    this.onlyAvailable = this.main.getByRole("checkbox", { name: "Можно записаться" });
    this.showPast = this.main.getByRole("checkbox", { name: "Показать прошедшие" });
    this.resultCount = this.main.getByText(/^(Найдено: \d+|Обновляем список…)$/);
    this.events = this.main.getByRole("article");
    this.eventTitles = this.events.getByRole("heading", { level: 3 });
    this.emptyState = this.main.getByRole("heading", { name: "Ничего не нашлось" });
    this.resetFilters = this.main.getByRole("link", { name: "Сбросить фильтры" });
    this.pager = this.main.getByRole("navigation", { name: "Страницы афиши" });
    this.nextPageLink = this.pager.getByRole("link", { name: "Дальше" });
    this.prevPageLink = this.pager.getByRole("link", { name: "Назад" });
    this.pageIndicator = this.pager.getByText(/^Страница \d+ из \d+$/);
  }

  typeFilter(label: EventTypeLabel): Locator {
    return this.main.getByRole("radio", { name: label, exact: true });
  }

  eventCard(title: string): Locator {
    return this.events.filter({ has: this.page.getByRole("heading", { level: 3, name: title }) });
  }

  /**
   * Ввести запрос и дождаться его в URL. Если текст введён до гидратации React (замечено в WebKit,
   * flaky TC-20), React сбрасывает управляемое поле и Enter уходит с пустым запросом — тогда ввод повторяется.
   */
  async search(text: string): Promise<this> {
    await this.step(`Поиск «${text}»`, async () => {
      for (let attempt = 1; ; attempt++) {
        await this.searchBox.fill(text);
        await this.searchBox.press("Enter");
        try {
          await this.page.waitForURL((url) => url.searchParams.get("q") === text, { timeout: 5_000 });
          return;
        } catch (error) {
          if (attempt === 2) throw error;
        }
      }
    });
    return this;
  }

  async filterByType(label: EventTypeLabel): Promise<this> {
    await this.step(`Фильтр по формату «${label}»`, () => this.typeFilter(label).check());
    return this;
  }

  async filterByTag(label: string): Promise<this> {
    await this.step(`Фильтр по теме «${label}»`, async () => {
      await this.tagSelect.selectOption({ label });
    });
    return this;
  }

  async sortBy(label: SortLabel): Promise<this> {
    await this.step(`Сортировка «${label}»`, async () => {
      await this.sortSelect.selectOption({ label });
    });
    return this;
  }

  async toggleOnlyAvailable(): Promise<this> {
    await this.step("Переключить «Можно записаться»", () => this.onlyAvailable.click());
    return this;
  }

  async nextPage(): Promise<this> {
    await this.step("Следующая страница", () => this.nextPageLink.click());
    return this;
  }

  async prevPage(): Promise<this> {
    await this.step("Предыдущая страница", () => this.prevPageLink.click());
    return this;
  }

  async resetAllFilters(): Promise<this> {
    await this.step("Сбросить фильтры", () => this.resetFilters.click());
    return this;
  }

  async openEvent(title: string): Promise<EventPage> {
    return this.step(`Открыть мероприятие «${title}»`, async () => {
      const link = this.eventCard(title).getByRole("link", { name: title });
      const href = (await link.getAttribute("href")) ?? "";
      await link.click();
      const event = new EventPage(this.page, href.split("/").pop() ?? "");
      await this.page.waitForURL(`**${event.path}`);
      return event;
    });
  }
}
