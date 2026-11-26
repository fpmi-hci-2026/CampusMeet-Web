"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Star } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { timeRange } from "@/lib/format";
import type { ScheduleItem } from "@/lib/types";
import styles from "./ScheduleList.module.css";

export function ScheduleList({ eventId, initial }: { eventId: string; initial: ScheduleItem[] }) {
  const { user, ready } = useAuth();
  const key = ready && user ? `/events/${eventId}/schedule` : null;
  const { data, mutate } = useSWR<ScheduleItem[]>(key, { fallbackData: initial });
  const { mutate: mutateGlobal } = useSWRConfig();
  const [error, setError] = useState<string | null>(null);
  const items = data ?? initial;

  async function toggle(item: ScheduleItem) {
    setError(null);
    const optimistic = items.map((i) => (i.id === item.id ? { ...i, in_my_schedule: !i.in_my_schedule } : i));
    try {
      await mutate(
        async () => {
          await (item.in_my_schedule ? api.del(`/me/schedule/${item.id}`) : api.put(`/me/schedule/${item.id}`));
          return optimistic;
        },
        { optimisticData: optimistic, rollbackOnError: true, revalidate: false },
      );
      void mutateGlobal("/me/schedule");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (items.length === 0) return <p className={styles.empty}>Программа появится ближе к дате мероприятия.</p>;

  return (
    <>
      {!user && ready && (
        <p className={styles.hint}>
          <Link href={`/login?next=/events/${eventId}`}>Войдите</Link>, чтобы собрать личную программу из докладов.
        </p>
      )}
      <ol className={styles.list}>
        {items.map((item) => (
          <li key={item.id} className={styles.item}>
            <time className={styles.time} dateTime={item.start_time}>
              {timeRange(item.start_time, item.end_time)}
            </time>
            <div className={styles.text}>
              <h3 className={styles.title}>{item.title}</h3>
              <p className={styles.meta}>
                {item.room}
                {item.speaker_name && <span>{item.speaker_name}</span>}
              </p>
            </div>
            {user && (
              <button
                type="button"
                className={`btn btn--ghost ${styles.star}`}
                aria-pressed={item.in_my_schedule}
                aria-label={item.in_my_schedule ? `Убрать «${item.title}» из моей программы` : `Добавить «${item.title}» в мою программу`}
                onClick={() => toggle(item)}
              >
                <Star size={22} aria-hidden="true" fill={item.in_my_schedule ? "currentColor" : "none"} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
