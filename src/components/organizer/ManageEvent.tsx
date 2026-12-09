"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, statusLabels, ticketLabels } from "@/lib/format";
import type { Attendee, CampusEvent, EventStats } from "@/lib/types";
import { ConfirmDialog } from "../ConfirmDialog";
import { EventEditor } from "./EventEditor";
import { ScheduleEditor } from "./ScheduleEditor";
import styles from "./Organizer.module.css";

type Tab = "details" | "schedule" | "people" | "stats";
const TABS: Record<Tab, string> = { details: "Данные", schedule: "Программа", people: "Участники", stats: "Статистика" };

export function ManageEvent({ id }: { id: string }) {
  const router = useRouter();
  const { data: event, error, mutate } = useSWR<CampusEvent>(`/events/${id}`);
  const [tab, setTab] = useState<Tab>("details");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (error) return <p className="alert alert--error" role="alert">Не удалось открыть мероприятие: {error.message}</p>;
  if (!event) return <div className="skeleton" style={{ height: "20rem" }} aria-hidden="true" />;
  if (!event.can_manage) return <p className="alert alert--error" role="alert">Это мероприятие ведёт другой организатор.</p>;

  async function remove() {
    try {
      await api.del(`/events/${id}`);
      router.replace("/organizer");
    } catch (e) {
      setDeleteError((e as Error).message);
      setConfirmDelete(false);
    }
  }

  return (
    <>
      <Link href="/organizer" className="btn btn--ghost" style={{ marginLeft: "calc(var(--s-3) * -1)" }}>
        <ArrowLeft size={18} aria-hidden="true" /> Все мероприятия
      </Link>
      <header className={styles.head}>
        <div className="page-head">
          <h1>{event.title}</h1>
          <p className="lede">
            {statusLabels[event.status]}, {dateTime(event.start_time)}, версия {event.version}
          </p>
        </div>
        {event.status !== "draft" && (
          <Link href={`/events/${event.id}`} className="btn btn--secondary">
            <ExternalLink size={18} aria-hidden="true" /> Страница в афише
          </Link>
        )}
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Разделы мероприятия">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <button key={key} type="button" role="tab" id={`mt-${key}`} aria-selected={tab === key} aria-controls="manage-panel" className={styles.tab} onClick={() => setTab(key)}>
            {TABS[key]}
          </button>
        ))}
      </div>

      <div id="manage-panel" role="tabpanel" aria-labelledby={`mt-${tab}`}>
        {tab === "details" && (
          <>
            {/* key по id, а не по версии: смена версии после сохранения пересоздавала форму
                и стирала сообщение «Изменения сохранены» (BUG-04). If-Match берёт актуальную версию из props. */}
            <EventEditor key={event.id} initial={event} onSaved={(saved) => mutate(saved, { revalidate: false })} />
            {event.status === "draft" && (
              <div style={{ marginTop: "var(--s-7)" }}>
                <button type="button" className="btn btn--danger" onClick={() => setConfirmDelete(true)}>
                  Удалить черновик
                </button>
                {deleteError && <p className="field-error">{deleteError}</p>}
              </div>
            )}
          </>
        )}
        {tab === "schedule" && <ScheduleEditor event={event} />}
        {tab === "people" && <People id={id} />}
        {tab === "stats" && <Stats id={id} />}
      </div>

      <ConfirmDialog open={confirmDelete} title="Удалить черновик?" confirmLabel="Удалить" danger onConfirm={remove} onClose={() => setConfirmDelete(false)}>
        <p>Черновик «{event.title}» и его программа будут удалены без возможности восстановления.</p>
      </ConfirmDialog>
    </>
  );
}

function People({ id }: { id: string }) {
  const { data, error } = useSWR<Attendee[]>(`/events/${id}/attendees`);
  if (error) return <p className="alert alert--error">{error.message}</p>;
  if (!data) return <div className="skeleton" style={{ height: "10rem" }} />;
  if (!data.length) return <p className="empty">Пока никто не записался.</p>;
  return (
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Участники">
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Участник</th>
            <th scope="col">Статус</th>
            <th scope="col">Код</th>
            <th scope="col">Записался</th>
          </tr>
        </thead>
        <tbody>
          {data.map((a) => (
            <tr key={a.id}>
              <th scope="row">
                {a.full_name}
                <span className={styles.sub}>{a.email}</span>
              </th>
              <td>{ticketLabels[a.status]}</td>
              <td className="mono">{a.ticket_code}</td>
              <td>{dateTime(a.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stats({ id }: { id: string }) {
  const { data, error } = useSWR<EventStats>(`/events/${id}/stats`, { refreshInterval: 10000 });
  if (error) return <p className="alert alert--error">{error.message}</p>;
  if (!data) return <div className="skeleton" style={{ height: "10rem" }} />;
  const rows: [string, number, string?][] = [
    ["Записаны", data.registered + data.checked_in, "accent"],
    ["Прошли на вход", data.checked_in],
    ["Лист ожидания", data.waitlisted],
    ["Отменили", data.cancelled],
  ];
  const max = Math.max(data.capacity_limit, ...rows.map((r) => r[1]));
  return (
    <div className={styles.bars}>
      <p>
        Заполненность {Math.round(data.fill_rate * 100)}%, свободно {data.free_spots} из {data.capacity_limit}. Обновляется каждые 10 секунд.
      </p>
      {rows.map(([label, value, tone]) => (
        <div key={label} className={styles.bar}>
          <span>{label}</span>
          <span className={styles.barTrack} aria-hidden="true">
            <span className={styles.barFill} data-tone={tone} style={{ inlineSize: `${(value / max) * 100}%` }} />
          </span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
