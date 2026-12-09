"use client";

import Link from "next/link";
import useSWR from "swr";
import { Plus } from "lucide-react";
import { dateTime, statusLabels, typeLabels } from "@/lib/format";
import type { CampusEvent } from "@/lib/types";
import styles from "./Organizer.module.css";

export function OrganizerDashboard() {
  const { data, error, isLoading } = useSWR<CampusEvent[]>("/me/events");
  const events = data ?? [];
  const open = events.filter((e) => e.status === "registration_open");
  const seats = open.reduce((sum, e) => sum + e.registered_count, 0);
  const capacity = open.reduce((sum, e) => sum + e.capacity_limit, 0);

  return (
    <>
      <header className={styles.head}>
        <div className="page-head">
          <h1>Кабинет организатора</h1>
          <p className="lede">Ваши мероприятия, заполненность и очередь.</p>
        </div>
        <Link href="/organizer/new" className="btn btn--primary">
          <Plus size={18} aria-hidden="true" />
          Создать мероприятие
        </Link>
      </header>

      <dl className={styles.kpis}>
        <div>
          <dt>Регистрация открыта</dt>
          <dd>{open.length}</dd>
        </div>
        <div>
          <dt>Занято мест</dt>
          <dd>
            {seats}
            <small> из {capacity}</small>
          </dd>
        </div>
        <div>
          <dt>В листах ожидания</dt>
          <dd>{events.reduce((sum, e) => sum + e.waitlist_count, 0)}</dd>
        </div>
        <div>
          <dt>Черновики</dt>
          <dd>{events.filter((e) => e.status === "draft").length}</dd>
        </div>
      </dl>

      {isLoading && (
        <div className="skeleton" style={{ height: "14rem" }} role="status" aria-label="Загружаем мероприятия">
          <span className="visually-hidden">Загружаем мероприятия…</span>
        </div>
      )}
      {error && <p className="alert alert--error" role="alert">Не удалось загрузить мероприятия: {error.message}</p>}
      {!isLoading && !error && (
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Мероприятия организатора">
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Мероприятие</th>
                <th scope="col">Дата</th>
                <th scope="col">Статус</th>
                <th scope="col" className={styles.num}>
                  Занято
                </th>
                <th scope="col" className={styles.num}>
                  Очередь
                </th>
                <th scope="col" className={styles.num}>
                  Прошли
                </th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <th scope="row">
                    <Link href={`/organizer/events/${event.id}`}>{event.title}</Link>
                    <span className={styles.sub}>{typeLabels[event.event_type]}</span>
                  </th>
                  <td>{dateTime(event.start_time)}</td>
                  <td>
                    <span className={`badge ${event.status === "registration_open" ? "badge--accent" : event.status === "draft" ? "badge--warn" : ""}`}>{statusLabels[event.status]}</span>
                  </td>
                  <td className={styles.num}>
                    {event.registered_count}/{event.capacity_limit}
                  </td>
                  <td className={styles.num}>{event.waitlist_count}</td>
                  <td className={styles.num}>{event.checked_in_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
