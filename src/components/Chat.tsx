"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { dateTime, ticketLabels } from "@/lib/format";
import type { ChatItem, ChatResponse, TicketStatus } from "@/lib/types";
import styles from "./Chat.module.css";

interface Message {
  id: number;
  role: "user" | "bot";
  text: string;
  items?: ChatItem[];
  tool?: string | null;
}

const START = ["Найди хакатон", "Что есть про ИИ?", "Сколько мест на лекции про Expo?", "Мои билеты"];

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 0, role: "bot", text: "Здравствуйте! Я помогу найти мероприятие, проверить места и показать ваши билеты." },
  ]);
  const [suggestions, setSuggestions] = useState(START);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLOListElement>(null);
  const counter = useRef(1);

  useEffect(() => {
    log.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages]);

  async function send(message: string) {
    const clean = message.trim();
    if (!clean || busy) return;
    setText("");
    setMessages((m) => [...m, { id: counter.current++, role: "user", text: clean }]);
    setBusy(true);
    try {
      const reply = await api.post<ChatResponse>("/assistant/chat", { message: clean.slice(0, 500) });
      setMessages((m) => [...m, { id: counter.current++, role: "bot", text: reply.reply, items: reply.items, tool: reply.tool }]);
      if (reply.suggestions.length) setSuggestions(reply.suggestions);
    } catch (error) {
      setMessages((m) => [...m, { id: counter.current++, role: "bot", text: `Не получилось ответить: ${(error as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.chat}>
      <ol ref={log} className={styles.log} aria-live="polite" aria-label="История сообщений">
        {messages.map((m) => (
          <li key={m.id} className={styles.message} data-role={m.role}>
            <span className="visually-hidden">{m.role === "user" ? "Вы:" : "Ассистент:"}</span>
            <p className={styles.bubble}>{m.text}</p>
            {m.items && m.items.length > 0 && (
              <ul className={styles.cards}>
                {m.items.map((item) => (
                  <li key={item.id} className={styles.card}>
                    <Link href={item.kind === "event" ? `/events/${item.id}` : item.kind === "ticket" ? "/tickets" : "/schedule"}>{item.title}</Link>
                    <span>
                      {dateTime(item.start_time)}
                      {item.kind === "event" && item.status === "registration_open" && `, свободно ${item.free_spots}`}
                      {item.kind === "ticket" && item.status && `, ${ticketLabels[item.status as TicketStatus]}`}
                      {item.kind === "session" && `, ${item.event_title}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {m.tool && <span className={styles.tool}>Данные: инструмент {m.tool}</span>}
          </li>
        ))}
        {busy && (
          <li className={styles.message} data-role="bot">
            <p className={styles.bubble}>Ищу…</p>
          </li>
        )}
      </ol>
      <div className={styles.suggestions} role="group" aria-label="Подсказки">
        {suggestions.map((s) => (
          <button key={s} type="button" className={styles.suggestion} onClick={() => send(s)} disabled={busy}>
            {s}
          </button>
        ))}
      </div>
      <form
        className={styles.form}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <label htmlFor="chat-input" className="visually-hidden">
          Сообщение ассистенту
        </label>
        <input id="chat-input" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Например: что есть про дизайн?" maxLength={500} autoComplete="off" enterKeyHint="send" />
        <button type="submit" className="btn btn--primary" disabled={busy || !text.trim()} aria-label="Отправить">
          <SendHorizontal size={20} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
