import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { EventForm, type EventFormData } from "./components/EventForm";

const RESTRICTED = "Этот раздел доступен только организаторам мероприятий.";

/** Кабинет организатора: KPI, таблица своих мероприятий, переход к созданию. */
export class OrganizerDashboardPage extends BasePage {
  readonly path = "/organizer";
  readonly createLink: Locator;
  readonly table: Locator;
  readonly rows: Locator;
  readonly loading: Locator;
  readonly restricted: Locator;
  readonly signInPrompt: Locator;

  constructor(page: Page) {
    super(page);
    this.createLink = this.main.getByRole("link", { name: "Создать мероприятие" });
    this.table = this.main.getByRole("region", { name: "Мероприятия организатора" });
    this.rows = this.table.getByRole("row");
    this.loading = this.main.getByRole("status", { name: "Загружаем мероприятия" });
    this.restricted = this.main.getByText(RESTRICTED);
    this.signInPrompt = this.main.getByText("Войдите, чтобы увидеть кабинет организатора.");
  }

  eventLink(title: string): Locator {
    return this.table.getByRole("link", { name: title, exact: true });
  }

  async startCreating(): Promise<NewEventPage> {
    return this.step("Перейти к созданию мероприятия", async () => {
      await this.createLink.click();
      const next = new NewEventPage(this.page);
      await this.page.waitForURL(`**${next.path}`);
      return next;
    });
  }

  async openEvent(title: string): Promise<ManageEventPage> {
    return this.step(`Открыть «${title}» в кабинете`, async () => {
      await this.eventLink(title).click();
      await this.page.waitForURL(/\/organizer\/events\/[^/]+$/);
      return new ManageEventPage(this.page, new URL(this.page.url()).pathname.split("/").pop() ?? "");
    });
  }
}

/** /organizer/new — форма нового мероприятия. После создания открывается страница управления. */
export class NewEventPage extends BasePage {
  readonly path = "/organizer/new";
  readonly form: EventForm;

  constructor(page: Page) {
    super(page);
    this.form = new EventForm(page);
  }

  async fill(data: Partial<EventFormData>): Promise<this> {
    await this.step("Заполнить форму мероприятия", () => this.form.fill(data));
    return this;
  }

  /** Отправка без ожидания перехода — для негативных сценариев. */
  async submit(): Promise<this> {
    await this.step("Отправить форму", () => this.form.submit());
    return this;
  }

  async create(data: Partial<EventFormData>): Promise<ManageEventPage> {
    return this.step("Создать мероприятие", async () => {
      await this.form.fill(data);
      await this.form.submit();
      await this.page.waitForURL(/\/organizer\/events\/[^/]+$/);
      return new ManageEventPage(this.page, new URL(this.page.url()).pathname.split("/").pop() ?? "");
    });
  }
}

/** /organizer/events/:id — вкладки «Данные», «Программа», «Участники», «Статистика», удаление черновика. */
export class ManageEventPage extends BasePage {
  readonly path: string;
  readonly form: EventForm;
  readonly subtitle: Locator;
  readonly deleteDraftButton: Locator;
  readonly dialog: ConfirmDialog;
  readonly addSessionButton: Locator;
  readonly saveScheduleButton: Locator;
  readonly restricted: Locator;

  constructor(page: Page, readonly eventId: string) {
    super(page);
    this.path = `/organizer/events/${eventId}`;
    this.form = new EventForm(page);
    this.subtitle = this.main.getByText(/, версия \d+$/);
    this.deleteDraftButton = this.main.getByRole("button", { name: "Удалить черновик" });
    this.dialog = new ConfirmDialog(page);
    this.addSessionButton = this.main.getByRole("button", { name: "Добавить пункт" });
    this.saveScheduleButton = this.main.getByRole("button", { name: "Сохранить программу" });
    this.restricted = this.main.getByText(RESTRICTED);
  }

  tab(name: "Данные" | "Программа" | "Участники" | "Статистика"): Locator {
    return this.main.getByRole("tab", { name });
  }

  sessionField(index: number, label: "Название" | "Аудитория" | "Начало" | "Конец"): Locator {
    return this.main.getByRole("group", { name: `Пункт программы ${index}` }).getByLabel(label);
  }

  async openTab(name: "Данные" | "Программа" | "Участники" | "Статистика"): Promise<this> {
    await this.step(`Вкладка «${name}»`, () => this.tab(name).click());
    return this;
  }

  async save(data: Partial<EventFormData>): Promise<this> {
    await this.step("Сохранить изменения мероприятия", async () => {
      await this.form.fill(data);
      await this.form.submit();
    });
    return this;
  }

  /** Добавить пункт и сохранить программу; время по умолчанию оставляется таким, какое предложила форма. */
  async addSession(title: string, room: string, time?: { start: string; end: string }): Promise<this> {
    await this.step(`Добавить в программу «${title}»`, async () => {
      const groups = this.main.getByRole("group", { name: /^Пункт программы/ });
      const index = (await groups.count()) + 1;
      await this.addSessionButton.click();
      await this.sessionField(index, "Название").fill(title);
      await this.sessionField(index, "Аудитория").fill(room);
      if (time) {
        await this.sessionField(index, "Начало").fill(time.start);
        await this.sessionField(index, "Конец").fill(time.end);
      }
      await this.saveScheduleButton.click();
    });
    return this;
  }

  async deleteDraft(): Promise<OrganizerDashboardPage> {
    return this.step("Удалить черновик", async () => {
      await this.deleteDraftButton.click();
      await this.dialog.confirm("Удалить");
      const dashboard = new OrganizerDashboardPage(this.page);
      await this.page.waitForURL((url) => url.pathname === dashboard.path);
      return dashboard;
    });
  }
}
