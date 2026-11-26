import Link from "next/link";
import { dayNumber, shortMonth, time, typeLabels, weekday } from "@/lib/format";
import type { CampusEvent } from "@/lib/types";
import { EventCover } from "./EventCover";
import { SeatMeter } from "./SeatMeter";
import styles from "./EventRow.module.css";

/** One line of the printed-programme style catalogue: date column, artwork, title, venue and seats. */
export function EventRow({ event, priority = false }: { event: CampusEvent; priority?: boolean }) {
  const past = event.status === "completed";
  return (
    <article className={styles.row} data-past={past || undefined}>
      <div className={styles.date} aria-hidden="true">
        <span className={styles.day}>{dayNumber(event.start_time)}</span>
        <span className={styles.month}>
          {shortMonth(event.start_time)}, {weekday(event.start_time)}
        </span>
      </div>
      <div className={styles.body}>
        <p className={styles.kind}>
          {typeLabels[event.event_type]}
          <time dateTime={event.start_time} className={styles.when}>
            <span className="visually-hidden">{new Date(event.start_time).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "Europe/Minsk" })}, </span>
            {time(event.start_time)}
          </time>
        </p>
        <h3 className={styles.title}>
          <Link href={`/events/${event.id}`} className={styles.link}>
            {event.title}
          </Link>
        </h3>
        <p className={styles.venue}>{event.venue_name}</p>
        <SeatMeter {...event} />
      </div>
      <EventCover cover={event.cover} sizes="(min-width: 56em) 280px, (min-width: 36em) 200px, 72px" priority={priority} className={styles.cover} />
    </article>
  );
}
