import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/** Страница 404 (несуществующее мероприятие или маршрут). */
export class NotFoundPage extends BasePage {
  readonly path: string;
  readonly toCatalogue: Locator;

  constructor(page: Page, path = "/events/ev-does-not-exist") {
    super(page);
    this.path = path;
    this.toCatalogue = this.main.getByRole("link", { name: "Открыть афишу" });
  }
}

/** Ассистент: подсказки, история сообщений, поле ввода. */
export class AssistantPage extends BasePage {
  readonly path = "/assistant";
  readonly history: Locator;
  readonly input: Locator;
  readonly sendButton: Locator;

  constructor(page: Page) {
    super(page);
    this.history = this.main.getByRole("list", { name: "История сообщений" });
    this.input = this.main.getByLabel("Сообщение ассистенту");
    this.sendButton = this.main.getByRole("button", { name: "Отправить" });
  }

  suggestion(text: string): Locator {
    return this.main.getByRole("group", { name: "Подсказки" }).getByRole("button", { name: text });
  }

  async ask(text: string): Promise<this> {
    await this.step(`Спросить ассистента: «${text}»`, async () => {
      await this.input.fill(text);
      await this.sendButton.click();
    });
    return this;
  }

  async useSuggestion(text: string): Promise<this> {
    await this.step(`Подсказка «${text}»`, () => this.suggestion(text).click());
    return this;
  }
}
