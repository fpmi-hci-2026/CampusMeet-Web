import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { CataloguePage } from "./CataloguePage";

/** Профиль: имя в билетах, активные сеансы, выход. */
export class ProfilePage extends BasePage {
  readonly path = "/profile";
  readonly nameInput: Locator;
  readonly saveNameButton: Locator;
  readonly logoutButton: Locator;
  readonly sessions: Locator;

  constructor(page: Page) {
    super(page);
    this.nameInput = this.main.getByLabel("Имя и фамилия", { exact: true });
    this.saveNameButton = this.main.getByRole("button", { name: "Сохранить" });
    this.logoutButton = this.main.getByRole("button", { name: "Выйти" });
    this.sessions = this.main.getByRole("region", { name: "Активные сеансы" }).getByRole("listitem");
  }

  async rename(fullName: string): Promise<this> {
    await this.step(`Сменить имя на «${fullName}»`, async () => {
      await this.nameInput.fill(fullName);
      await this.saveNameButton.click();
    });
    return this;
  }

  async logout(): Promise<CataloguePage> {
    return this.step("Выйти из аккаунта", async () => {
      await this.logoutButton.click();
      await this.page.waitForURL((url) => url.pathname === "/");
      return new CataloguePage(this.page);
    });
  }
}
