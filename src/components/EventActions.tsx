"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { CheckCircle2, Hourglass, PencilLine } from "lucide-react";
import { ApiError, api, newKey } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { availability } from "@/lib/format";
import type { CampusEvent, Ticket } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { SeatMeter } from "./SeatMeter";
import styles from "./EventActions.module.css";

const ERRORS: Record<string, string> = {
  QUOTA_EXHAUSTED: "Места закончились, пока вы смотрели страницу. Можно встать в лист ожидания.",
  REGISTRATION_CLOSED: "Регистрация на это мероприятие закрыта.",
  ALREADY_REGISTERED: "Вы уже записаны — билет в разделе «Билеты».",
  TICKET_ALREADY_USED: "Билет уже использован на входе, отменить его нельзя.",
};

export function EventActions({ initial }: { initial: CampusEvent }) {
  const { user, ready } = useAuth();
  const key = ready && user ? `/events/${initial.id}` : null;
  const { data, mutate } = useSWR<CampusEvent>(key, { fallbackData: initial });
  const event = data ?? initial;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const state = availability(event);
  const ticket = event.my_ticket;

  async function register() {
    setBusy(true);
    setMessage(null);
    try {
      const created = await api.post<Ticket>(`/events/${event.id}/registrations`, { join_waitlist: true }, {
        headers: { "Idempotency-Key": newKey() },
      });
      setMessage(created.status === "registered"
        ? { tone: "success", text: "Готово, место за вами. QR-билет — в разделе «Билеты»." }
        : { tone: "success", text: "Вы в листе ожидания. Если место освободится, билет появится автоматически." });
      await mutate();
    } catch (error) {
      const code = error instanceof ApiError ? error.code : "";
      setMessage({ tone: "error", text: ERRORS[code] ?? (error as Error).message });
      await mutate();
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!ticket) return;
    setBusy(true);
    try {
      await api.del(`/tickets/${ticket.id}`);
      setMessage({ tone: "success", text: "Запись отменена. Место передано следующему в очереди." });
      await mutate();
    } catch (error) {
      const code = error instanceof ApiError ? error.code : "";
      setMessage({ tone: "error", text: ERRORS[code] ?? (error as Error).message });
    } finally {
      setBusy(false);
      setConfirmCancel(false);
    }
  }

  return (
    <div className={styles.panel}>
      <SeatMeter {...event} />
      {event.waitlist_count > 0 && <p className={styles.note}>В листе ожидания: {event.waitlist_count}</p>}

      {ticket?.status === "registered" || ticket?.status === "checked_in" ? (
        <div className={styles.status} data-tone="accent">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{ticket.status === "checked_in" ? "Вы уже прошли на мероприятие" : "Вы записаны"}</span>
        </div>
      ) : ticket?.status === "waitlisted" ? (
        <div className={styles.status} data-tone="warn">
          <Hourglass size={20} aria-hidden="true" />
          <span>Вы в листе ожидания</span>
        </div>
      ) : null}

      <div className={styles.buttons}>
        {!ready ? (
          <span className={`skeleton ${styles.buttonSkeleton}`} />
        ) : !user ? (
          state === "closed" ? null : (
            <Link href={`/login?next=/events/${event.id}`} className="btn btn--primary btn--block">
              Войти и записаться
            </Link>
          )
        ) : ticket ? (
          <>
            <Link href="/tickets" className="btn btn--primary btn--block">
              Открыть билет
            </Link>
            {ticket.status !== "checked_in" && (
              <button type="button" className="btn btn--danger btn--block" onClick={() => setConfirmCancel(true)} disabled={busy}>
                {ticket.status === "waitlisted" ? "Покинуть очередь" : "Отменить запись"}
              </button>
            )}
          </>
        ) : state === "open" || state === "few" ? (
          <button type="button" className="btn btn--accent btn--block" onClick={register} disabled={busy}>
            {busy ? "Записываем…" : "Записаться"}
          </button>
        ) : state === "waitlist" ? (
          <button type="button" className="btn btn--primary btn--block" onClick={register} disabled={busy}>
            {busy ? "Записываем…" : "Встать в лист ожидания"}
          </button>
        ) : null}

        {event.can_manage && (
          <Link href={`/organizer/events/${event.id}`} className="btn btn--secondary btn--block">
            <PencilLine size={18} aria-hidden="true" />
            Управлять мероприятием
          </Link>
        )}
      </div>

      <div aria-live="polite">{message && <p className={`alert alert--${message.tone}`}>{message.text}</p>}</div>

      <ConfirmDialog
        open={confirmCancel}
        title={ticket?.status === "waitlisted" ? "Покинуть лист ожидания?" : "Отменить запись?"}
        confirmLabel={ticket?.status === "waitlisted" ? "Покинуть очередь" : "Отменить запись"}
        danger
        busy={busy}
        onConfirm={cancel}
        onClose={() => setConfirmCancel(false)}
      >
        <p>Ваше место сразу получит первый человек из очереди. Записаться снова можно, только если останутся места.</p>
      </ConfirmDialog>
    </div>
  );
}
