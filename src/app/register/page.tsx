import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import styles from "../auth.module.css";

export const metadata: Metadata = { title: "Регистрация" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className={`container page ${styles.wrap}`}>
      <header className="page-head">
        <h1>Регистрация</h1>
        <p className="lede">Один аккаунт для афиши, QR-билетов и мобильного приложения.</p>
      </header>
      <AuthForm mode="register" nextPath={typeof next === "string" ? next : undefined} />
    </div>
  );
}
