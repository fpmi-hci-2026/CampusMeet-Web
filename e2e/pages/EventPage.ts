import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { TicketsPage } from "./TicketsPage";

/** Карточка мероприятия и панель записи (запись, лист ожидания, отмена). */
export class EventPage extends BasePage {
  readonly path: string;
  readonly registrationPanel: Locator;
  readonly registerButton: Locator;
  readonly waitlistButton: Locator;
  readonly loginToRegister: Locator;
  readonly openTicketLink: Locator;
  readonly cancelButton: Locator;
  readonly leaveQueueButton: Locator;
  readonly manageLink: Locator;
  readonly registeredStatus: Locator;
  readonly waitlistedStatus: Locator;
  readonly feedback: Locator;
  readonly dialog: ConfirmDialog;

  constructor(page: Page, readonly eventId: string) {
    super(page);
    this.path = `/events/${eventId}`;
    this.registrationPanel = page.getByRole("complementary", { name: "Регистрация" });
    this.registerButton = this.registrationPanel.getByRole("button", { name: "Записаться" });
    this.waitlistButton = this.registrationPanel.getByRole("button", { name: "Встать в лист ожидания" });
    this.loginToRegister = this.registrationPanel.getByRole("link", { name: "Войти и записаться" });
    this.openTicketLink = this.registrationPanel.getByRole("link", { name: "Открыть билет" });
    this.cancelButton = this.registrationPanel.getByRole("button", { name: "Отменить запись" });
    this.leaveQueueButton = this.registrationPanel.getByRole("button", { name: "Покинуть очередь" });
    this.manageLink = this.registrationPanel.getByRole("link", { name: "Управлять мероприятием" });
    this.registeredStatus = this.registrationPanel.getByText("Вы записаны", { exact: true });
    this.waitlistedStatus = this.registrationPanel.getByText("Вы в листе ожидания", { exact: true });
    this.feedback = this.registrationPanel.locator("[aria-live=polite]");
    this.dialog = new ConfirmDialog(page);
  }

  async register(): Promise<this> {
    await this.step("Записаться на мероприятие", () => this.registerButton.click());
    return this;
  }

  async joinWaitlist(): Promise<this> {
    await this.step("Встать в лист ожидания", () => this.waitlistButton.click());
    return this;
  }

  async cancelRegistration(): Promise<this> {
    await this.step("Отменить запись и подтвердить", async () => {
      await this.cancelButton.click();
      await this.dialog.confirm("Отменить запись");
    });
    return this;
  }

  async openTicket(): Promise<TicketsPage> {
    return this.step("Открыть билет", async () => {
      await this.openTicketLink.click();
      const tickets = new TicketsPage(this.page);
      await this.page.waitForURL(`**${tickets.path}`);
      return tickets;
    });
  }
}
