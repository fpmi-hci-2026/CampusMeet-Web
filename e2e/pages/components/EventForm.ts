import type { Locator, Page } from "@playwright/test";

/** Значения формы в том виде, как их вводит человек (datetime-local — местное время Минска). */
export interface EventFormData {
  title: string;
  slug: string;
  type: "Митап" | "Хакатон" | "Воркшоп" | "Лекция" | "Нетворкинг";
  status: "Черновик" | "Регистрация открыта" | "Регистрация закрыта" | "Завершено" | "Отменено";
  start: string;
  end: string;
  capacity: string;
  description: string;
  tags: string;
}

/** Форма создания/редактирования мероприятия (используется на /organizer/new и во вкладке «Данные»). */
export class EventForm {
  readonly title: Locator;
  readonly slug: Locator;
  readonly type: Locator;
  readonly status: Locator;
  readonly start: Locator;
  readonly end: Locator;
  readonly venue: Locator;
  readonly capacity: Locator;
  readonly waitlist: Locator;
  readonly description: Locator;
  readonly tags: Locator;
  readonly cover: Locator;
  readonly submitButton: Locator;
  readonly formError: Locator;
  readonly savedNotice: Locator;

  constructor(page: Page) {
    const form = page.getByRole("main").locator("form");
    this.title = form.getByLabel("Название", { exact: true });
    this.slug = form.getByLabel("Адрес страницы", { exact: true });
    this.type = form.getByLabel("Формат", { exact: true });
    this.status = form.getByLabel("Статус", { exact: true });
    this.start = form.getByLabel("Начало", { exact: true });
    this.end = form.getByLabel("Окончание", { exact: true });
    this.venue = form.getByLabel("Площадка", { exact: true });
    this.capacity = form.getByLabel("Мест", { exact: true });
    this.waitlist = form.getByRole("checkbox", { name: /Лист ожидания/ });
    this.description = form.getByLabel("Описание", { exact: true });
    this.tags = form.getByLabel("Темы", { exact: true });
    this.cover = form.getByLabel("Обложка", { exact: true });
    this.submitButton = form.getByRole("button", { name: /Создать мероприятие|Сохранить изменения/ });
    this.formError = form.getByRole("alert");
    this.savedNotice = form.getByText("Изменения сохранены");
  }

  async fill(data: Partial<EventFormData>): Promise<void> {
    if (data.title !== undefined) await this.title.fill(data.title);
    if (data.slug !== undefined) await this.slug.fill(data.slug);
    if (data.type) await this.type.selectOption({ label: data.type });
    if (data.status) await this.status.selectOption({ label: data.status });
    if (data.start !== undefined) await this.start.fill(data.start);
    if (data.end !== undefined) await this.end.fill(data.end);
    if (data.capacity !== undefined) await this.capacity.fill(data.capacity);
    if (data.description !== undefined) await this.description.fill(data.description);
    if (data.tags !== undefined) await this.tags.fill(data.tags);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}

/**
 * datetime-local значение «через N дней в HH:00» по часам браузера (Europe/Minsk).
 * Дата берётся по UTC — так же, как в фабрике `futureIso`, чтобы день совпадал с мероприятиями из API
 * независимо от часового пояса машины, где запущен Playwright.
 */
export function localInput(daysFromNow: number, hour: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(hour)}:00`;
}
