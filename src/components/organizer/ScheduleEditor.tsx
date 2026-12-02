"use client";

import { useState } from "react";
import useSWR from "swr";
import { Plus, Trash2 } from "lucide-react";
import { ApiError, api, newKey } from "@/lib/api";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";
import type { CampusEvent, ScheduleItem } from "@/lib/types";
import styles from "./Organizer.module.css";

interface Row {
  key: string;
  id?: string;
  title: string;
  room: string;
  start: string;
  end: string;
}

const toRow = (item: ScheduleItem): Row => ({ key: item.id, id: item.id, title: item.title, room: item.room, start: toLocalInput(item.start_time), end: toLocalInput(item.end_time) });

const HOUR = 60 * 60 * 1000;

/**
 * Время нового пункта: начало мероприятия и +1 час, но не позже его окончания.
 * Раньше начало и конец совпадали, и сервер отклонял программу (BUG-05).
 */
export function newSessionTimes(event: Pick<CampusEvent, "start_time" | "end_time">) {
  const start = new Date(event.start_time).getTime();
  const end = Math.min(start + HOUR, new Date(event.end_time).getTime());
  return { start: toLocalInput(event.start_time), end: toLocalInput(new Date(end).toISOString()) };
}

export function ScheduleEditor({ event }: { event: CampusEvent }) {
  const { data, mutate } = useSWR<ScheduleItem[]>(`/events/${event.id}/schedule`);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const current = rows ?? (data ?? []).map(toRow);

  const update = (key: string, patch: Partial<Row>) => setRows(current.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const items = current.map((r) => ({ id: r.id, title: r.title.trim(), room: r.room.trim(), start_time: fromLocalInput(r.start), end_time: fromLocalInput(r.end) }));
      const saved = await api.put<ScheduleItem[]>(`/events/${event.id}/schedule`, { items });
      await mutate(saved, { revalidate: false });
      setRows(null);
      setStatus({ tone: "success", text: "Программа сохранена" });
    } catch (error) {
      setStatus({ tone: "error", text: error instanceof ApiError && error.errors ? Object.values(error.errors)[0] : (error as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.form}>
      {current.length === 0 && <p className="empty">В программе пока нет пунктов.</p>}
      {current.map((row, index) => (
        <fieldset key={row.key} className={styles.sessionRow}>
          <legend className="visually-hidden">Пункт программы {index + 1}</legend>
          <div className="field">
            <label htmlFor={`t-${row.key}`}>Название</label>
            <input id={`t-${row.key}`} className="input" value={row.title} onChange={(e) => update(row.key, { title: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`r-${row.key}`}>Аудитория</label>
            <input id={`r-${row.key}`} className="input" value={row.room} onChange={(e) => update(row.key, { room: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`s-${row.key}`}>Начало</label>
            <input id={`s-${row.key}`} type="datetime-local" className="input" value={row.start} onChange={(e) => update(row.key, { start: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`e-${row.key}`}>Конец</label>
            <input id={`e-${row.key}`} type="datetime-local" className="input" value={row.end} onChange={(e) => update(row.key, { end: e.target.value })} />
          </div>
          <button type="button" className="btn btn--ghost" aria-label={`Удалить пункт «${row.title || index + 1}»`} onClick={() => setRows(current.filter((r) => r.key !== row.key))}>
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </fieldset>
      ))}
      <div className={styles.formActions}>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() =>
            setRows([...current, { key: newKey(), title: "", room: "", ...newSessionTimes(event) }])
          }
        >
          <Plus size={18} aria-hidden="true" /> Добавить пункт
        </button>
        <button type="button" className="btn btn--primary" onClick={save} disabled={busy || rows === null}>
          {busy ? "Сохраняем…" : "Сохранить программу"}
        </button>
      </div>
      <div aria-live="polite">{status && <p className={`alert alert--${status.tone}`}>{status.text}</p>}</div>
    </div>
  );
}
