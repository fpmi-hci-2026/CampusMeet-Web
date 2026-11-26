"use client";

import Link from "next/link";
import useSWR from "swr";
import { AlertTriangle, X } from "lucide-react";
import { api } from "@/lib/api";
import { fullDate, timeRange } from "@/lib/format";
import type { MyScheduleItem } from "@/lib/types";
import styles from "./MySchedule.module.css";

export function MySchedule() {
  const { data, error, isLoading, mutate } = useSWR<MyScheduleItem[]>("/me/schedule");
  if (isLoading) return <div className="skeleton" style={{ height: "12rem" }} aria-hidden="true" />;
  if (error) return <p className="alert alert--error" role="alert">Не удалось загрузить программу: {error.message}</p>;
  const items = data ?? [];
  if (!items.length) {
    return (
      <div className="empty">
        <p>Пока пусто. Откройте мероприятие и отметьте интересные доклады звёздочкой.</p>
        <Link href="/" className="btn btn--primary">
          Открыть афишу
        </Link>
      </div>
    );
  }

  const remove = (id: string) =>
    mutate(() => api.del<MyScheduleItem[]>(`/me/schedule/${id}`), { optimisticData: items.filter((i) => i.id !== id), rollbackOnError: true });

  const days = new Map<string, MyScheduleItem[]>();
  items.forEach((item) => {
    const day = fullDate(item.start_time);
    days.set(day, [...(days.get(day) ?? []), item]);
  });
  const conflicts = items.filter((i) => i.conflicts_with.length).length;

  return (
    <>
      {conflicts > 0 && (
        <p className="alert alert--info" role="status">
          Пересекаются по времени: {conflicts}. Выберите, на какой доклад пойдёте, и уберите лишний.
        </p>
      )}
      {[...days.entries()].map(([day, sessions]) => (
        <section key={day} className={styles.day} aria-label={day}>
          <h2 className={styles.dayTitle}>{day}</h2>
          <ol className={styles.list}>
            {sessions.map((item) => (
              <li key={item.id} className={styles.item} data-conflict={item.conflicts_with.length > 0 || undefined}>
                <time className={styles.time} dateTime={item.start_time}>
                  {timeRange(item.start_time, item.end_time)}
                </time>
                <div>
                  <h3 className={styles.title}>{item.title}</h3>
                  <p className={styles.meta}>
                    <Link href={`/events/${item.event_id}`}>{item.event_title}</Link>
                    <span>{item.room}</span>
                    {item.speaker_name && <span>{item.speaker_name}</span>}
                  </p>
                  {item.conflicts_with.length > 0 && (
                    <p className={styles.conflict}>
                      <AlertTriangle size={16} aria-hidden="true" /> Пересекается с другим докладом
                    </p>
                  )}
                </div>
                <button type="button" className="btn btn--ghost" aria-label={`Убрать «${item.title}» из программы`} onClick={() => remove(item.id)}>
                  <X size={20} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
