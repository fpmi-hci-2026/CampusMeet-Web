import { env } from "../../config/env";
import { newUser } from "../../data/factories";
import { authSchema, healthSchema, problemSchema, schemaErrors } from "../../data/schemas";
import { expect, test } from "../../fixtures/test";

/** Интеграционные тесты API: здоровье сервиса, регистрация, вход, токены и сессии (ЛР7–8). */
test.describe("API: аутентификация", { tag: "@api" }, () => {
  test("API-01 GET /health — 200 и схема ответа", async ({ api }) => {
    const response = await api.get("/health");

    expect(response.status()).toBe(200);
    expect(schemaErrors(healthSchema, await response.json())).toEqual([]);
  });

  test("API-02 POST /auth/register — 201, схема, пароль не возвращается", async ({ api }) => {
    const user = newUser();
    const response = await api.post("/auth/register", { full_name: user.fullName, email: user.email.toUpperCase(), password: user.password });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(schemaErrors(authSchema, body)).toEqual([]);
    expect(body.user).toMatchObject({ email: user.email, role: "attendee" }); // email нормализован
    expect(JSON.stringify(body)).not.toContain(user.password);
  });

  /** Невалидные тела запроса (классы эквивалентности + границы; черновик сгенерирован LLM, сверен со схемой RegisterRequest). */
  const invalidRegistrations = [
    { name: "пустое тело", data: {}, fields: ["email", "password", "full_name"] },
    { name: "пароль 7 символов (граница 8)", data: { full_name: "Анна Ли", email: "anna@example.com", password: "abc1234" }, fields: ["password"] },
    { name: "пароль без цифр", data: { full_name: "Анна Ли", email: "anna@example.com", password: "abcdefgh" }, fields: ["body"] },
    { name: "email без домена", data: { full_name: "Анна Ли", email: "anna@", password: "abcd1234" }, fields: ["email"] },
    { name: "имя 1 символ (граница 2)", data: { full_name: "А", email: "anna@example.com", password: "abcd1234" }, fields: ["full_name"] },
    { name: "имя 151 символ (граница 150)", data: { full_name: "А".repeat(151), email: "anna@example.com", password: "abcd1234" }, fields: ["full_name"] },
  ];

  for (const { name, data, fields } of invalidRegistrations) {
    test(`API-03 POST /auth/register — 422 (${name})`, async ({ api }) => {
      const response = await api.post("/auth/register", data);

      expect(response.status()).toBe(422);
      const body = await response.json();
      expect(schemaErrors(problemSchema, body)).toEqual([]);
      expect(body.code).toBe("VALIDATION_ERROR");
      expect(Object.keys(body.errors)).toEqual(expect.arrayContaining(fields));
    });
  }

  test("API-04 POST /auth/register — 409 для занятого email", async ({ api, freshUser }) => {
    const response = await api.post("/auth/register", { full_name: "Другой Человек", email: freshUser.email, password: "abcd12345" });

    expect(response.status()).toBe(409);
    expect((await response.json()).code).toBe("EMAIL_TAKEN");
  });

  test("API-05 POST /auth/login — 401 при неверном пароле и при неизвестном email (одинаковый ответ)", async ({ api }) => {
    const wrongPassword = await api.post("/auth/login", { email: env.attendee.email, password: "wrong-password" });
    const unknownEmail = await api.post("/auth/login", { email: newUser().email, password: "wrong-password" });

    expect(wrongPassword.status()).toBe(401);
    expect(unknownEmail.status()).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
  });

  test("API-06 авторизация по токену: без токена 401, с мусором 401, с JWT 200", async ({ api, freshUser }) => {
    const anonymous = await api.get("/me");
    const garbage = await api.get("/me", "not-a-jwt");
    const valid = await api.get("/me", freshUser.session.access_token);

    expect(anonymous.status()).toBe(401);
    expect((await anonymous.json()).code).toBe("MISSING_TOKEN");
    expect(garbage.status()).toBe(401);
    expect((await garbage.json()).code).toBe("INVALID_TOKEN");
    expect(valid.status()).toBe(200);
    expect((await valid.json()).email).toBe(freshUser.email);
  });

  test("API-07 refresh-токен ротируется: старый после обновления недействителен", async ({ api, freshUser }) => {
    const first = await api.post("/auth/refresh", { refresh_token: freshUser.session.refresh_token });
    expect(first.status()).toBe(200);
    expect(schemaErrors(authSchema, await first.json())).toEqual([]);

    const reused = await api.post("/auth/refresh", { refresh_token: freshUser.session.refresh_token });
    expect(reused.status()).toBe(401);
    expect((await reused.json()).code).toBe("INVALID_REFRESH_TOKEN");
  });

  test("API-08 logout отзывает сессию: access-токен больше не принимается", async ({ api, freshUser }) => {
    const token = freshUser.session.access_token;
    expect((await api.post("/auth/logout", undefined, token)).status()).toBe(204);

    const after = await api.get("/me", token);
    expect(after.status()).toBe(401);
    expect((await after.json()).code).toBe("SESSION_REVOKED");
  });
});
