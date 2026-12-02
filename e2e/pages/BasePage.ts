import { test, type Locator, type Page } from "@playwright/test";
import { AppHeader } from "./components/AppHeader";
import { BottomNav } from "./components/BottomNav";

/**
 * Базовый Page Object.
 * Правила POM ЛР9: методы только действуют и читают состояние (без expect),
 * локаторы — по ролям ARIA, подписям и тексту; навигация возвращает объект следующей страницы.
 */
export abstract class BasePage {
  readonly header: AppHeader;
  readonly bottomNav: BottomNav;
  readonly main: Locator;

  constructor(readonly page: Page) {
    this.header = new AppHeader(page);
    this.bottomNav = new BottomNav(page);
    this.main = page.getByRole("main");
  }

  /** Путь страницы относительно baseURL. */
  abstract readonly path: string;

  /** Главный заголовок страницы. */
  get heading(): Locator {
    return this.main.getByRole("heading", { level: 1 });
  }

  /**
   * Сообщение об ошибке внутри <main>. Next.js держит свой role="alert" для объявления
   * смены маршрута, поэтому поиск ограничен основной областью.
   */
  get errorAlert(): Locator {
    return this.main.getByRole("alert");
  }

  async open(query = ""): Promise<this> {
    await this.step(`Открыть ${this.path}${query}`, async () => {
      await this.page.goto(this.path + query);
    });
    return this;
  }

  /** Шаг отчёта (HTML/Allure): действия page object видны в отчёте как вложенные шаги. */
  protected step<T>(title: string, body: () => Promise<T>): Promise<T> {
    return test.step(title, body, { box: true });
  }

  /** Ширина горизонтальной прокрутки документа (0 — нет горизонтального скролла). */
  horizontalOverflow(): Promise<number> {
    return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }
}
