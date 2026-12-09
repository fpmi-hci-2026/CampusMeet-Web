import type { Locator, Page } from "@playwright/test";

export type Section = "Афиша" | "Программа" | "Билеты" | "Ассистент";

/** Шапка: логотип, основная навигация (≥ 900 px), вход / профиль, кабинет организатора. */
export class AppHeader {
  readonly root: Locator;
  readonly nav: Locator;
  readonly loginLink: Locator;
  readonly profileLink: Locator;
  readonly organizerLink: Locator;
  readonly homeLink: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole("banner");
    this.nav = page.getByRole("navigation", { name: "Основная навигация" });
    this.loginLink = this.root.getByRole("link", { name: "Войти" });
    this.profileLink = this.root.getByRole("link", { name: /профиль/ });
    this.organizerLink = this.nav.getByRole("link", { name: "Кабинет" });
    this.homeLink = this.root.getByRole("link", { name: "CampusMeet — на главную" });
  }

  sectionLink(section: Section): Locator {
    return this.nav.getByRole("link", { name: section, exact: true });
  }

  async goTo(section: Section): Promise<void> {
    await this.sectionLink(section).click();
  }

  async openProfile(): Promise<void> {
    await this.profileLink.click();
  }

  async openLogin(): Promise<void> {
    await this.loginLink.click();
  }

  async openOrganizer(): Promise<void> {
    await this.organizerLink.click();
  }
}
