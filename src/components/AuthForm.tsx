"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import styles from "./AuthForm.module.css";

type Errors = Partial<Record<"full_name" | "email" | "password" | "form", string>>;

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export function validate(mode: "login" | "register", values: Record<string, string>): Errors {
  const errors: Errors = {};
  if (mode === "register" && values.full_name.trim().length < 2) errors.full_name = "Укажите имя и фамилию";
  if (!/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(values.email.trim())) errors.email = "Введите email в формате name@example.com";
  if (mode === "register") {
    if (values.password.length < 8) errors.password = "Минимум 8 символов";
    else if (!/\d/.test(values.password) || !/\p{L}/u.test(values.password)) errors.password = "Добавьте хотя бы одну букву и одну цифру";
  } else if (!values.password) errors.password = "Введите пароль";
  return errors;
}

export function AuthForm({ mode, nextPath }: { mode: "login" | "register"; nextPath?: string }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const next = safeNext(nextPath ?? null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(["full_name", "email", "password"].map((k) => [k, String(form.get(k) ?? "")]));
    const found = validate(mode, values);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") await login(values.email, values.password);
      else await register(values.full_name, values.email, values.password);
      router.replace(next);
    } catch (error) {
      if (error instanceof ApiError && error.errors) {
        setErrors(Object.fromEntries(Object.entries(error.errors).map(([k, v]) => [k, v])) as Errors);
      } else {
        setErrors({ form: (error as Error).message });
      }
      setBusy(false);
    }
  }

  const field = (name: "full_name" | "email" | "password", label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} className="input" aria-invalid={errors[name] ? true : undefined} aria-describedby={`${name}-msg`} required {...props} />
      <span id={`${name}-msg`} className={errors[name] ? "field-error" : undefined}>
        {errors[name] ?? (hint ? <small>{hint}</small> : null)}
      </span>
    </div>
  );

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {errors.form && (
        <p className="alert alert--error" role="alert">
          {errors.form}
        </p>
      )}
      {mode === "register" && field("full_name", "Имя и фамилия", { autoComplete: "name", maxLength: 150 })}
      {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", maxLength: 255 })}
      {field(
        "password",
        "Пароль",
        { type: "password", autoComplete: mode === "login" ? "current-password" : "new-password", minLength: mode === "register" ? 8 : 1, maxLength: 128 },
        mode === "register" ? "Не короче 8 символов, буквы и цифры" : undefined,
      )}
      <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
        {busy ? "Подождите…" : mode === "login" ? "Войти" : "Создать аккаунт"}
      </button>
      <p className={styles.switch}>
        {mode === "login" ? (
          <>
            Нет аккаунта? <Link href={`/register?next=${encodeURIComponent(next)}`}>Зарегистрируйтесь</Link>
          </>
        ) : (
          <>
            Уже есть аккаунт? <Link href={`/login?next=${encodeURIComponent(next)}`}>Войдите</Link>
          </>
        )}
      </p>
    </form>
  );
}
