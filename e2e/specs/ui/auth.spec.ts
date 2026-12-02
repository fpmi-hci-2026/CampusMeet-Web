import { env } from "../../config/env";
import { newUser } from "../../data/factories";
import { expect, test } from "../../fixtures/test";
import { ProfilePage, RegisterPage, TicketsPage } from "../../pages";

/**
 * Аутентификация и сессии (SRS-AUTH, ЛР8 §3.3) — предусловие US-01; тест-кейсы TC-01…TC-08.
 * Сессии здесь всегда собственные (UI-вход или freshUser): выход из общей storageState-сессии
 * отозвал бы её для остальных тестов.
 */
test.describe("Аутентификация", { tag: "@auth" }, () => {
  test("TC-01 успешный вход возвращает на страницу из параметра next", { tag: ["@smoke", "@mobile"] }, async ({ loginPage, freshUser, page }) => {
    await loginPage.openWithNext("/tickets");
    await loginPage.fill(freshUser);
    const tickets = await loginPage.submitAndGoTo(new TicketsPage(page));

    await expect(tickets.heading).toHaveText("Мои билеты");
    await expect(tickets.header.profileLink).toContainText(freshUser.fullName.split(" ")[0]);
    await expect(tickets.header.loginLink).toBeHidden();
  });

  test("TC-02 неверный пароль — понятная ошибка, пользователь остаётся на форме", async ({ loginPage, page }) => {
    await loginPage.open();
    await loginPage.fill({ email: env.attendee.email, password: "wrong-password-1" });
    await loginPage.submit();

    await expect(loginPage.errorAlert).toHaveText("Неверный email или пароль");
    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.submitButton).toBeEnabled();
  });

  test("TC-03 незарегистрированный email — та же ошибка (нет перечисления аккаунтов)", async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.fill({ email: newUser().email, password: "any-password-1" });
    await loginPage.submit();

    await expect(loginPage.errorAlert).toHaveText("Неверный email или пароль");
  });

  test("TC-04 выход завершает сессию и скрывает личные разделы", async ({ signedInUser, profilePage, page }) => {
    await profilePage.open();
    await expect(profilePage.main.getByRole("heading", { name: signedInUser.fullName })).toBeVisible();

    const catalogue = await profilePage.logout();
    await expect(catalogue.header.loginLink).toBeVisible();

    const tickets = await new TicketsPage(page).open();
    await expect(tickets.signInPrompt).toBeVisible();
  });

  test("TC-05 гость на закрытой странице попадает на вход и возвращается после него", { tag: "@smoke" }, async ({ ticketsPage, freshUser, page }) => {
    await ticketsPage.open();
    await expect(ticketsPage.signInPrompt).toBeVisible();

    const login = await ticketsPage.signIn();
    await expect(page).toHaveURL(/\/login\?next=%2Ftickets$/);
    await login.fill(freshUser);
    const back = await login.submitAndGoTo(new TicketsPage(page));

    await expect(back.emptyUpcoming).toBeVisible();
  });

  test("TC-06 регистрация нового пользователя и автоматический вход", { tag: "@smoke" }, async ({ registerPage, page }) => {
    const user = newUser();
    await registerPage.openWithNext("/profile");
    await registerPage.fill(user);
    const profile = await registerPage.submitAndGoTo(new ProfilePage(page));

    await expect(profile.main.getByRole("heading", { name: user.fullName })).toBeVisible();
    await expect(profile.main.getByText(`${user.email}, Участник`)).toBeVisible();
  });

  test("TC-07 повторная регистрация на занятый email отклоняется", async ({ registerPage, freshUser, page }) => {
    await registerPage.open();
    await registerPage.fill({ fullName: "Дубликат Тестов", email: freshUser.email, password: "another-pass-1" });
    await registerPage.submit();

    await expect(registerPage.errorAlert).toHaveText("Пользователь с таким email уже зарегистрирован");
    await expect(page).toHaveURL(/\/register$/);
  });

  test("TC-08 ссылка «Зарегистрируйтесь» сохраняет параметр next", async ({ loginPage, page }) => {
    await loginPage.openWithNext("/schedule");
    await loginPage.registerLink.click();

    await expect(page).toHaveURL(/\/register\?next=%2Fschedule$/);
    await expect(new RegisterPage(page).heading).toHaveText("Регистрация");
  });
});
