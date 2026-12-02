"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { api } from "@/lib/api";
import { fullDate, ticketLabels, timeRange } from "@/lib/format";
import type { Ticket } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { QrCode } from "./QrCode";
import styles from "./TicketList.module.css";

const ACTIVE = new Set(["registered", "waitlisted"]);

export function TicketList() {
  const { data, error, isLoading, mutate } = useSWR<{ items: Ticket[] }>("/me/tickets");
  const [tab, setTab] = useState<"active" | "archive">("active");
  const [cancelling, setCancelling] = useState<Ticket | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  if (isLoading)
    return (
      <div className="skeleton" style={{ height: "16rem" }} role="status" aria-label="Загружаем билеты">
        <span className="visually-hidden">Загружаем билеты…</span>
      </div>
    );
  if (error) return <p className="alert alert--error" role="alert">Не удалось загрузить билеты: {error.message}</p>;

  const items = data?.items ?? [];
  const active = items.filter((t) => ACTIVE.has(t.status) && new Date(t.event_end_time).getTime() > now);
  const archive = items.filter((t) => !active.includes(t));
  const shown = tab === "active" ? active : archive;

  async function cancel() {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api.del(`/tickets/${cancelling.id}`);
      setNotice(`Запись на «${cancelling.event_title}» отменена.`);
      await mutate();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
      setCancelling(null);
    }
  }

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label="Билеты">
        {(["active", "archive"] as const).map((key) => (
          <button key={key} type="button" role="tab" id={`tab-${key}`} aria-controls="tickets-panel" aria-selected={tab === key} className={styles.tab} onClick={() => setTab(key)}>
            {key === "active" ? `Предстоящие (${active.length})` : `Архив (${archive.length})`}
          </button>
        ))}
      </div>
      <div aria-live="polite">{notice && <p className="alert alert--success">{notice}</p>}</div>
      <div id="tickets-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {shown.length === 0 ? (
          <div className="empty">
            <p>{tab === "active" ? "Предстоящих билетов нет." : "Архив пуст."}</p>
            <Link href="/" className="btn btn--primary">
              Выбрать мероприятие
            </Link>
          </div>
        ) : (
          <ul className={styles.list}>
            {shown.map((ticket) => (
              <li key={ticket.id} className={styles.ticket} data-status={ticket.status}>
                <div className={styles.info}>
                  <span className={`badge ${ticket.status === "registered" ? "badge--accent" : ticket.status === "waitlisted" ? "badge--warn" : ""}`}>
                    {ticketLabels[ticket.status]}
                    {ticket.waitlist_position ? `, вы ${ticket.waitlist_position}-й` : ""}
                  </span>
                  <h2 className={styles.title}>
                    <Link href={`/events/${ticket.event_id}`}>{ticket.event_title}</Link>
                  </h2>
                  <p className={styles.meta}>
                    <time dateTime={ticket.event_start_time}>{fullDate(ticket.event_start_time)}</time>, {timeRange(ticket.event_start_time, ticket.event_end_time)}
                  </p>
                  <p className={styles.meta}>{ticket.venue_name}</p>
                  <p className={styles.code}>
                    Код билета <span className="mono">{ticket.ticket_code}</span>
                  </p>
                  {ACTIVE.has(ticket.status) && (
                    <button type="button" className={`btn btn--ghost ${styles.cancel}`} onClick={() => setCancelling(ticket)}>
                      {ticket.status === "waitlisted" ? "Покинуть очередь" : "Отменить запись"}
                    </button>
                  )}
                </div>
                {ticket.qr_payload && (ticket.status === "registered" || ticket.status === "checked_in") && (
                  <div className={styles.stub}>
                    <QrCode value={ticket.qr_payload} label={`QR-код билета на «${ticket.event_title}»`} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog
        open={!!cancelling}
        title="Отменить запись?"
        confirmLabel="Отменить запись"
        danger
        busy={busy}
        onConfirm={cancel}
        onClose={() => setCancelling(null)}
      >
        <p>Место на «{cancelling?.event_title}» сразу перейдёт следующему в листе ожидания.</p>
      </ConfirmDialog>
    </>
  );
}
