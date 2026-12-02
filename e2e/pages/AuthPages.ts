import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export interface Credentials {
  email: string;
  password: string;
}

/** Общая часть форм входа и регистрации: поля, ошибки (через aria-describedby), отправка. */
abstract class AuthFormPage extends BasePage {
  readonly email: Locator;
  readonly password: Locator;
  abstract readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.email = this.main.getByLabel("Email");
    this.password = this.main.getByLabel("Пароль");
  }

  /** Отправить форму, ничего не ожидая (для негативных сценариев). */
  async submit(): Promise<this> {
    await this.step("Отправить форму", () => this.submitButton.click());
    return this;
  }

  /** Отправить и дождаться ухода со страницы формы на `target` (позитивный сценарий). */
  async submitAndGoTo<T extends BasePage>(target: T): Promise<T> {
    await this.step(`Отправить форму и перейти на ${target.path}`, async () => {
      await this.submitButton.click();
      await this.page.waitForURL((url) => url.pathname === target.path.split("?")[0]);
    });
    return target;
  }
}

export class LoginPage extends AuthFormPage {
  readonly path = "/login";
  readonly submitButton: Locator;
  readonly registerLink: Locator;
  readonly demoAccounts: Locator;

  constructor(page: Page) {
    super(page);
    this.submitButton = this.main.getByRole("button", { name: "Войти" });
    this.registerLink = this.main.getByRole("link", { name: "Зарегистрируйтесь" });
    this.demoAccounts = page.getByRole("complementary", { name: "Демо-аккаунты" });
  }

  async fill({ email, password }: Credentials): Promise<this> {
    await this.step(`Ввести учётные данные ${email}`, async () => {
      await this.email.fill(email);
      await this.password.fill(password);
    });
    return this;
  }

  /** Открыть вход с параметром ?next= (куда вернуть после входа). */
  openWithNext(next: string): Promise<this> {
    return this.open(`?next=${encodeURIComponent(next)}`);
  }
}

export interface Registration extends Credentials {
  fullName: string;
}

export class RegisterPage extends AuthFormPage {
  readonly path = "/register";
  readonly fullName: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.fullName = this.main.getByLabel("Имя и фамилия");
    this.submitButton = this.main.getByRole("button", { name: "Создать аккаунт" });
  }

  async fill(data: Partial<Registration>): Promise<this> {
    await this.step("Заполнить форму регистрации", async () => {
      if (data.fullName !== undefined) await this.fullName.fill(data.fullName);
      if (data.email !== undefined) await this.email.fill(data.email);
      if (data.password !== undefined) await this.password.fill(data.password);
    });
    return this;
  }

  openWithNext(next: string): Promise<this> {
    return this.open(`?next=${encodeURIComponent(next)}`);
  }
}
