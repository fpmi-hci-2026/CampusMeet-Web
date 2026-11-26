import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import styles from "../auth.module.css";

export const metadata: Metadata = { title: "Вход" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className={`container page ${styles.wrap}`}>
      <header className="page-head">
        <h1>Вход</h1>
        <p className="lede">Билеты, очередь и личная программа сохраняются в вашем аккаунте.</p>
      </header>
      <AuthForm mode="login" nextPath={typeof next === "string" ? next : undefined} />
      <aside className={styles.demo} aria-label="Демо-аккаунты">
        Для проверки лабораторной работы можно войти под демо-аккаунтами с паролем <span className="mono">campusmeet2026</span>:
        <ul>
          <li>
            <span className="mono">artem@example.invalid</span> — участник
          </li>
          <li>
            <span className="mono">maxim@example.invalid</span> — организатор
          </li>
          <li>
            <span className="mono">daria@example.invalid</span> — волонтёр на входе
          </li>
        </ul>
      </aside>
    </div>
  );
}
