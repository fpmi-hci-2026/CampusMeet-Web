"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { isOrganizer, useAuth } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import type { Profile, Session } from "@/lib/types";
import styles from "./ProfileView.module.css";

const ROLES: Record<string, string> = {
  attendee: "Участник",
  team_lead: "Капитан команды",
  speaker: "Спикер",
  volunteer: "Волонтёр",
  organizer: "Организатор",
  admin: "Администратор",
};

function device(agent: string) {
  if (!agent) return "Неизвестное устройство";
  if (/Expo|okhttp|CFNetwork/i.test(agent)) return "Мобильное приложение";
  const browser = /Firefox/.test(agent) ? "Firefox" : /Edg/.test(agent) ? "Edge" : /Chrome/.test(agent) ? "Chrome" : /Safari/.test(agent) ? "Safari" : "Браузер";
  const os = /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iOS" : /Windows/.test(agent) ? "Windows" : /Mac OS/.test(agent) ? "macOS" : /Linux/.test(agent) ? "Linux" : "";
  return os ? `${browser}, ${os}` : browser;
}

export function ProfileView() {
  const { user, logout, setUser } = useAuth();
  const router = useRouter();
  const { data: profile, mutate } = useSWR<Profile>("/me");
  const { data: sessions, mutate: mutateSessions, error: sessionsError } = useSWR<Session[]>("/me/sessions");
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(null);
    setError(null);
    const fullName = String(new FormData(e.currentTarget).get("full_name") ?? "").trim();
    if (fullName.length < 2) return setError("Укажите имя и фамилию");
    try {
      const updated = await api.patch<Profile>("/me", { full_name: fullName });
      await mutate(updated, { revalidate: false });
      setUser(updated);
      setSaved("Имя сохранено");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function revoke(id: string) {
    await api.del(`/me/sessions/${id}`);
    await mutateSessions();
  }

  return (
    <div className={styles.grid}>
      <section className={styles.card} aria-labelledby="me-title">
        <h2 id="me-title">{profile?.full_name ?? user?.full_name}</h2>
        <p className={styles.muted}>
          {profile?.email ?? user?.email}, {ROLES[user?.role ?? "attendee"]}
        </p>
        <dl className={styles.stats}>
          <div>
            <dt>Активные билеты</dt>
            <dd>{profile?.tickets_active ?? "—"}</dd>
          </div>
          <div>
            <dt>Доклады в программе</dt>
            <dd>{profile?.favourites ?? "—"}</dd>
          </div>
        </dl>
        {isOrganizer(user) && (
          <Link href="/organizer" className="btn btn--primary">
            Кабинет организатора
          </Link>
        )}
      </section>

      <section className={styles.card} aria-labelledby="name-title">
        <h2 id="name-title">Имя в билетах</h2>
        <form className={styles.form} onSubmit={saveName}>
          <div className="field">
            <label htmlFor="full_name">Имя и фамилия</label>
            <input id="full_name" name="full_name" className="input" defaultValue={profile?.full_name ?? user?.full_name} key={profile?.full_name} autoComplete="name" maxLength={150} aria-invalid={error ? true : undefined} aria-describedby="name-msg" />
            <span id="name-msg" className={error ? "field-error" : undefined} aria-live="polite">
              {error ?? saved}
            </span>
          </div>
          <button type="submit" className="btn btn--secondary">
            Сохранить
          </button>
        </form>
      </section>

      <section className={`${styles.card} ${styles.wide}`} aria-labelledby="sessions-title">
        <h2 id="sessions-title">Активные сеансы</h2>
        {sessionsError ? (
          <p className={styles.muted}>Список сеансов доступен при входе по паролю.</p>
        ) : (
          <ul className={styles.sessions}>
            {(sessions ?? []).map((session) => (
              <li key={session.id}>
                <div>
                  <strong>{device(session.user_agent)}</strong>
                  {session.current && <span className="badge badge--accent">Этот сеанс</span>}
                  <p className={styles.muted}>Последняя активность {dateTime(session.last_used_at)}</p>
                </div>
                {!session.current && (
                  <button type="button" className="btn btn--ghost" onClick={() => revoke(session.id)}>
                    Завершить
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="btn btn--danger"
          onClick={async () => {
            await logout();
            router.replace("/");
          }}
        >
          <LogOut size={18} aria-hidden="true" />
          Выйти
        </button>
      </section>
    </div>
  );
}
