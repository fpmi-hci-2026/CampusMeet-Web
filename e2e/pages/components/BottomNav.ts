import type { Locator, Page } from "@playwright/test";
import type { Section } from "./AppHeader";

/** Нижняя панель вкладок: мобильная навигация (< 900 px). */
export class BottomNav {
  readonly root: Locator;

  constructor(page: Page) {
    this.root = page.getByRole("navigation", { name: "Навигация по разделам" });
  }

  tab(section: Section): Locator {
    return this.root.getByRole("link", { name: section, exact: true });
  }

  async goTo(section: Section): Promise<void> {
    await this.tab(section).click();
  }
}
