import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Clock } from "lucide-react";
import { EventActions } from "@/components/EventActions";
import { EventCover } from "@/components/EventCover";
import { ScheduleList } from "@/components/ScheduleList";
import { fullDate, statusLabels, timeRange, typeLabels } from "@/lib/format";
import { load } from "@/lib/server";
import type { CampusEvent, ScheduleItem } from "@/lib/types";
import styles from "./page.module.css";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const result = await load<CampusEvent>(`/events/${encodeURIComponent(id)}`);
  if (!result.ok) return { title: "Мероприятие" };
  return { title: result.data.title, description: result.data.description.slice(0, 160) };
}

export default async function EventPage({ params }: { params: Params }) {
  const { id } = await params;
  const [eventResult, scheduleResult] = await Promise.all([
    load<CampusEvent>(`/events/${encodeURIComponent(id)}`),
    load<ScheduleItem[]>(`/events/${encodeURIComponent(id)}/schedule`),
  ]);
  if (!eventResult.ok && eventResult.status === 404) notFound();
  if (!eventResult.ok) {
    return (
      <div className="container page">
        <div className="alert alert--error" role="alert">
          Не удалось загрузить мероприятие: {eventResult.message}
        </div>
      </div>
    );
  }
  const event = eventResult.data;
  const schedule = scheduleResult.ok ? scheduleResult.data : [];

  return (
    <article className={`container page ${styles.layout}`}>
      <Link href="/" className={`btn btn--ghost ${styles.back}`}>
        <ArrowLeft size={18} aria-hidden="true" />
        Вся афиша
      </Link>

      <header className={styles.head}>
        <p className={styles.kind}>
          <span>{typeLabels[event.event_type]}</span>
          {event.status !== "registration_open" && <span className="badge">{statusLabels[event.status]}</span>}
        </p>
        <h1 className={styles.title}>{event.title}</h1>
        <ul className={styles.facts}>
          <li>
            <Clock size={18} aria-hidden="true" />
            <span>
              <time dateTime={event.start_time}>{fullDate(event.start_time)}</time>, {timeRange(event.start_time, event.end_time)}
            </span>
          </li>
          <li>
            <MapPin size={18} aria-hidden="true" />
            <span>
              {event.venue_name}
              <span className={styles.address}>{event.venue_address}</span>
            </span>
          </li>
        </ul>
      </header>

      <EventCover cover={event.cover} sizes="(min-width: 64em) 44rem, (min-width: 36em) 100vw, 1px" className={styles.cover} />

      <aside className={styles.side} aria-label="Регистрация">
        <EventActions initial={event} />
      </aside>

      <div className={styles.main}>
        <section aria-labelledby="about">
          <h2 id="about">О мероприятии</h2>
          <p className={styles.description}>{event.description || "Организатор ещё не добавил описание."}</p>
          {event.tags.length > 0 && (
            <ul className={styles.tags} aria-label="Темы">
              {event.tags.map((tag) => (
                <li key={tag}>
                  <Link href={`/?tag=${encodeURIComponent(tag)}`} className="badge">
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="programme" className={styles.programme}>
          <h2 id="programme">Программа</h2>
          <ScheduleList eventId={event.id} initial={schedule} />
        </section>
      </div>
    </article>
  );
}
