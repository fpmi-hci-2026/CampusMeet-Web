"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { ApiError, api } from "@/lib/api";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";
import { slugify, statusLabels, typeLabels } from "@/lib/format";
import type { CampusEvent, Venue } from "@/lib/types";
import styles from "./Organizer.module.css";

const COVERS: Record<string, string> = {
  ai: "Сеть (ИИ)", hackathon: "Сетка (хакатон)", design: "Фигуры (дизайн)", career: "Рост (карьера)",
  mobile: "Экраны (мобильная)", data: "Точки (данные)", security: "Контур (безопасность)", networking: "Связи (нетворкинг)",
};
const EDITABLE_STATUSES = ["draft", "registration_open", "registration_closed", "completed", "cancelled"] as const;

type Errors = Record<string, string>;

/** Поля, у которых есть своё место для сообщения об ошибке. Остальные ошибки сервера показываются над формой. */
const INLINE_FIELDS = new Set(["title", "slug", "start_time", "end_time", "capacity_limit", "tags"]);
const MAX_TAGS = 10;

/**
 * Ошибки сервера по полям → состояние формы. Раньше ошибки полей без своего места (tags, venue_id, cover…)
 * терялись, и форма молча не сохранялась (BUG-03).
 */
export function placeServerErrors(errors: Errors): Errors {
  const placed: Errors = {};
  const orphans: string[] = [];
  for (const [field, message] of Object.entries(errors)) {
    if (INLINE_FIELDS.has(field)) placed[field] = field === "tags" ? `Не больше ${MAX_TAGS} тем` : message;
    else orphans.push(message);
  }
  if (orphans.length) placed.form = `Проверьте данные: ${orphans.join("; ")}`;
  return placed;
}

export function EventEditor({ initial, onSaved }: { initial?: CampusEvent; onSaved?: (event: CampusEvent) => void }) {
  const router = useRouter();
  const { data: venues } = useSWR<Venue[]>("/venues");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    const f = new FormData(e.currentTarget);
    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      event_type: String(f.get("event_type")),
      status: String(f.get("status")),
      venue_id: String(f.get("venue_id")),
      start_time: fromLocalInput(String(f.get("start_time"))),
      end_time: fromLocalInput(String(f.get("end_time"))),
      capacity_limit: Number(f.get("capacity_limit")),
      waitlist_enabled: f.get("waitlist_enabled") === "on",
      description: String(f.get("description") ?? "").trim(),
      tags: String(f.get("tags") ?? "").split(",").map((t) => t.trim()).filter(Boolean),
      cover: String(f.get("cover")),
    };
    const local: Errors = {};
    if (payload.title.length < 3) local.title = "Минимум 3 символа";
    if (!/^[a-z0-9-]{3,}$/.test(payload.slug)) local.slug = "Латиница, цифры и дефис, минимум 3 символа";
    if (!payload.start_time) local.start_time = "Укажите дату и время начала";
    if (!payload.end_time) local.end_time = "Укажите окончание";
    else if (payload.start_time && payload.end_time <= payload.start_time) local.end_time = "Окончание должно быть позже начала";
    if (!Number.isInteger(payload.capacity_limit) || payload.capacity_limit < 1) local.capacity_limit = "Целое число больше нуля";
    if (payload.tags.length > MAX_TAGS) local.tags = `Не больше ${MAX_TAGS} тем`;
    setErrors(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      const saved = initial
        ? await api.put<CampusEvent>(`/events/${initial.id}`, payload, { headers: { "If-Match": `"${initial.version}"` } })
        : await api.post<CampusEvent>("/events", payload);
      if (initial) {
        setNotice("Изменения сохранены");
        onSaved?.(saved);
      } else {
        router.push(`/organizer/events/${saved.id}`);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.errors) setErrors(placeServerErrors(error.errors));
        else if (error.code === "VERSION_CONFLICT") setErrors({ form: "Мероприятие изменили в другой вкладке. Обновите страницу и повторите правку." });
        else if (error.code === "INVALID_INTERVAL") setErrors({ end_time: error.message });
        else if (error.code === "CAPACITY_CONFLICT") setErrors({ capacity_limit: error.message });
        else setErrors({ form: error.message });
      } else setErrors({ form: (error as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const err = (name: string) =>
    errors[name] ? (
      <span id={`${name}-err`} className="field-error">
        {errors[name]}
      </span>
    ) : null;
  const invalid = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-err` } : {});

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {errors.form && (
        <p className="alert alert--error" role="alert">
          {errors.form}
        </p>
      )}
      <div className="field">
        <label htmlFor="title">Название</label>
        <input id="title" className="input" value={title} maxLength={200} required {...invalid("title")}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
        />
        {err("title")}
      </div>
      <div className="field">
        <label htmlFor="slug">Адрес страницы</label>
        <input id="slug" className="input mono" value={slug} maxLength={120} required {...invalid("slug")} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} />
        {err("slug") ?? <small>Только латиница, цифры и дефис</small>}
      </div>
      <div className={styles.pair}>
        <div className="field">
          <label htmlFor="event_type">Формат</label>
          <select id="event_type" name="event_type" className="input" defaultValue={initial?.event_type ?? "meetup"}>
            {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="status">Статус</label>
          <select id="status" name="status" className="input" defaultValue={initial?.status ?? "draft"}>
            {EDITABLE_STATUSES.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
          </select>
        </div>
      </div>
      <div className={styles.pair}>
        <div className="field">
          <label htmlFor="start_time">Начало</label>
          <input id="start_time" name="start_time" type="datetime-local" className="input" required defaultValue={initial ? toLocalInput(initial.start_time) : ""} {...invalid("start_time")} />
          {err("start_time")}
        </div>
        <div className="field">
          <label htmlFor="end_time">Окончание</label>
          <input id="end_time" name="end_time" type="datetime-local" className="input" required defaultValue={initial ? toLocalInput(initial.end_time) : ""} {...invalid("end_time")} />
          {err("end_time")}
        </div>
      </div>
      <div className={styles.pair}>
        <div className="field">
          <label htmlFor="venue_id">Площадка</label>
          <select id="venue_id" name="venue_id" className="input" defaultValue={initial?.venue_id} key={venues?.length}>
            {(venues ?? []).map((v) => <option key={v.id} value={v.id}>{v.name}, до {v.total_capacity} мест</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="capacity_limit">Мест</label>
          <input id="capacity_limit" name="capacity_limit" type="number" inputMode="numeric" min={1} max={5000} className="input" required defaultValue={initial?.capacity_limit ?? 40} {...invalid("capacity_limit")} />
          {err("capacity_limit") ?? <small>Не больше вместимости площадки</small>}
        </div>
      </div>
      <label className={styles.check}>
        <input type="checkbox" name="waitlist_enabled" defaultChecked={initial?.waitlist_enabled ?? true} />
        Лист ожидания, когда места закончатся
      </label>
      <div className="field">
        <label htmlFor="description">Описание</label>
        <textarea id="description" name="description" className="input" maxLength={4000} defaultValue={initial?.description} />
      </div>
      <div className={styles.pair}>
        <div className="field">
          <label htmlFor="tags">Темы</label>
          <input id="tags" name="tags" className="input" defaultValue={initial?.tags.join(", ")} placeholder="ai, web, design" {...invalid("tags")} />
          {err("tags") ?? <small>Через запятую, до {MAX_TAGS} тем</small>}
        </div>
        <div className="field">
          <label htmlFor="cover">Обложка</label>
          <select id="cover" name="cover" className="input" defaultValue={initial?.cover || "networking"}>
            {Object.entries(COVERS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      <div className={styles.formActions}>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Сохраняем…" : initial ? "Сохранить изменения" : "Создать мероприятие"}
        </button>
      </div>
      <div aria-live="polite">{notice && <p className="alert alert--success">{notice}</p>}</div>
    </form>
  );
}
