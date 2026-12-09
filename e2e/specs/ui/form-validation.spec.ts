import { EMAIL_ERROR, capacityCases, invalidEmails, nameCases, passwordCases, slugCases } from "../../data/form-cases";
import { expect, STORAGE, test } from "../../fixtures/test";
import { localInput } from "../../pages";

/**
 * Валидация форм: обязательные поля, формат, граничные значения, текст ошибок.
 * Ошибка связана с полем через aria-describedby, поэтому проверяется как accessible description —
 * это одновременно проверка доступности формы для скринридера.
 */
test.describe("Форма регистрации", { tag: "@validation" }, () => {
  test("TC-09 пустая форма: ошибки у всех обязательных полей, фокус на первом", async ({ registerPage }) => {
    await registerPage.open();
    await registerPage.submit();

    await expect(registerPage.fullName).toHaveAttribute("aria-invalid", "true");
    await expect(registerPage.fullName).toHaveAccessibleDescription("Укажите имя и фамилию");
    await expect(registerPage.email).toHaveAccessibleDescription(EMAIL_ERROR);
    await expect(registerPage.password).toHaveAccessibleDescription("Минимум 8 символов");
    await expect(registerPage.fullName).toBeFocused();
  });

  for (const { value, why } of invalidEmails) {
    test(`TC-10 email «${value}» отклоняется (${why})`, async ({ registerPage }) => {
      await registerPage.open();
      await registerPage.fill({ fullName: "Анна Ли", email: value, password: "abcd1234" });
      await registerPage.submit();

      await expect(registerPage.email).toHaveAttribute("aria-invalid", "true");
      await expect(registerPage.email).toHaveAccessibleDescription(EMAIL_ERROR);
      await expect(registerPage.email).toBeFocused();
    });
  }

  test("TC-11 граничные значения и состав пароля", async ({ registerPage }) => {
    await registerPage.open();
    for (const { value, error, why } of passwordCases) {
      await test.step(`${value} — ${why}`, async () => {
        await registerPage.fill({ fullName: "", email: "", password: value });
        await registerPage.submit();
        if (error) await expect(registerPage.password).toHaveAccessibleDescription(error);
        else await expect(registerPage.password).not.toHaveAttribute("aria-invalid");
      });
    }
  });

  test("TC-12 граница длины имени (после trim)", async ({ registerPage }) => {
    await registerPage.open();
    for (const { value, error, why } of nameCases) {
      await test.step(`«${value}» — ${why}`, async () => {
        await registerPage.fill({ fullName: value, email: "", password: "" });
        await registerPage.submit();
        if (error) await expect(registerPage.fullName).toHaveAccessibleDescription(error);
        else await expect(registerPage.fullName).not.toHaveAttribute("aria-invalid");
      });
    }
  });

  test("TC-13 вход: пустой пароль — «Введите пароль», запрос не отправляется", async ({ loginPage, page }) => {
    let calls = 0;
    page.on("request", (request) => request.url().includes("/auth/login") && calls++);
    await loginPage.open();
    await loginPage.fill({ email: "artem@example.invalid", password: "" });
    await loginPage.submit();

    await expect(loginPage.password).toHaveAccessibleDescription("Введите пароль");
    expect(calls).toBe(0);
  });
});

test.describe("Форма мероприятия (организатор)", { tag: "@validation" }, () => {
  test.use({ storageState: STORAGE.organizer });

  test("TC-14 окончание раньше начала — ошибка у поля «Окончание»", async ({ newEventPage }) => {
    await newEventPage.open();
    await newEventPage.fill({ title: "Проверка интервала", start: localInput(20, 18), end: localInput(20, 10) });
    await newEventPage.submit();

    await expect(newEventPage.form.end).toHaveAccessibleDescription("Окончание должно быть позже начала");
  });

  test("TC-15 обязательные даты не заполнены", async ({ newEventPage }) => {
    await newEventPage.open();
    await newEventPage.fill({ title: "Без дат" });
    await newEventPage.submit();

    await expect(newEventPage.form.start).toHaveAccessibleDescription("Укажите дату и время начала");
    await expect(newEventPage.form.end).toHaveAccessibleDescription("Укажите окончание");
  });

  test("TC-16 вместимость: ноль, отрицательное и дробное значения", async ({ newEventPage }) => {
    await newEventPage.open();
    await newEventPage.fill({ title: "Проверка мест", start: localInput(20, 10), end: localInput(20, 12) });
    for (const { value, error, why } of capacityCases) {
      await test.step(`${value} — ${why}`, async () => {
        await newEventPage.fill({ capacity: value });
        await newEventPage.submit();
        await expect(newEventPage.form.capacity).toHaveAccessibleDescription(error);
      });
    }
  });

  test("TC-17 вместимость больше площадки — ошибка сервера показана у поля", async ({ newEventPage }) => {
    await newEventPage.open();
    // «ФПМИ БГУ, ауд. 512» — 100 мест (первая площадка в списке): 101 — граница + 1.
    await newEventPage.fill({ title: "Больше площадки", start: localInput(21, 10), end: localInput(21, 12), capacity: "101" });
    await newEventPage.submit();

    await expect(newEventPage.form.capacity).toHaveAccessibleDescription(/превышает лимит площадки/);
  });

  test("TC-18 адрес страницы: недопустимые символы и длина", async ({ newEventPage }) => {
    await newEventPage.open();
    await newEventPage.fill({ title: "Проверка адреса", start: localInput(20, 10), end: localInput(20, 12) });
    for (const { value, why } of slugCases) {
      await test.step(`«${value}» — ${why}`, async () => {
        await newEventPage.fill({ slug: value });
        await newEventPage.submit();
        await expect(newEventPage.form.slug).toHaveAccessibleDescription("Латиница, цифры и дефис, минимум 3 символа");
      });
    }
  });
});
