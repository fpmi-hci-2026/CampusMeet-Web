import { describe, expect, it } from "vitest";
import { validate } from "@/components/AuthForm";

describe("auth form validation", () => {
  it("requires strong password and valid email on registration", () => {
    expect(validate("register", { full_name: "A", email: "bad", password: "short" })).toEqual({
      full_name: "Укажите имя и фамилию",
      email: "Введите email в формате name@example.com",
      password: "Минимум 8 символов",
    });
    expect(validate("register", { full_name: "Анна", email: "a@b.by", password: "onlyletters" }).password).toMatch(/цифру/);
    expect(validate("register", { full_name: "Анна Ли", email: "a@b.by", password: "пароль2026" })).toEqual({});
  });

  it("login only needs email and some password", () => {
    expect(validate("login", { full_name: "", email: "a@b.by", password: "" })).toEqual({ password: "Введите пароль" });
  });
});
