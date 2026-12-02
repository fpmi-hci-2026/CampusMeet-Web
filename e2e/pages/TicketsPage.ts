import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { LoginPage } from "./AuthPages";

/** «Билеты»: вкладки «Предстоящие» / «Архив», QR-коды, отмена, состояния загрузки/ошибки/пусто. */
export class TicketsPage extends BasePage {
  readonly path = "/tickets";
  readonly upcomingTab: Locator;
  readonly archiveTab: Locator;
  readonly panel: Locator;
  readonly tickets: Locator;
  readonly loading: Locator;
  readonly emptyUpcoming: Locator;
  readonly signInPrompt: Locator;
  readonly signInLink: Locator;
  readonly notice: Locator;
  readonly dialog: ConfirmDialog;

  constructor(page: Page) {
    super(page);
    this.upcomingTab = this.main.getByRole("tab", { name: /^Предстоящие/ });
    this.archiveTab = this.main.getByRole("tab", { name: /^Архив/ });
    this.panel = this.main.getByRole("tabpanel");
    this.tickets = this.panel.getByRole("listitem");
    this.loading = this.main.getByRole("status", { name: "Загружаем билеты" });
    this.emptyUpcoming = this.main.getByText("Предстоящих билетов нет.");
    this.signInPrompt = this.main.getByText("Войдите, чтобы увидеть свои билеты.");
    this.signInLink = this.main.getByRole("link", { name: "Войти" });
    this.notice = this.main.locator("[aria-live=polite]");
    this.dialog = new ConfirmDialog(page);
  }

  ticket(eventTitle: string): Locator {
    return this.tickets.filter({ has: this.page.getByRole("heading", { name: eventTitle }) });
  }

  qrCode(eventTitle: string): Locator {
    return this.main.getByRole("img", { name: `QR-код билета на «${eventTitle}»` });
  }

  async cancel(eventTitle: string): Promise<this> {
    await this.step(`Отменить билет на «${eventTitle}»`, async () => {
      await this.ticket(eventTitle).getByRole("button", { name: /Отменить запись|Покинуть очередь/ }).click();
      await this.dialog.confirm("Отменить запись");
    });
    return this;
  }

  async signIn(): Promise<LoginPage> {
    return this.step("Перейти ко входу", async () => {
      await this.signInLink.click();
      const login = new LoginPage(this.page);
      await this.page.waitForURL(`**${login.path}?**`);
      return login;
    });
  }
}
