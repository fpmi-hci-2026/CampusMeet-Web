/**
 * Фабрики тестовых данных. Всё уникально в пределах прогона (workerIndex + время + случайный хвост),
 * поэтому тесты не зависят друг от друга и от порядка запуска, а параллельные браузеры не конфликтуют.
 */
export interface EventPayload {
  title: string;
  slug: string;
  event_type: "meetup" | "hackathon" | "workshop" | "lecture" | "networking";
  status: "draft" | "registration_open" | "registration_closed" | "completed" | "cancelled";
  venue_id: string;
  start_time: string;
  end_time: string;
  capacity_limit: number;
  waitlist_enabled: boolean;
  description: string;
  tags: string[];
  cover: string;
}

export function uid(prefix = "e2e") {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Будущая дата: через `days` суток от «сейчас», час — в UTC. */
export function futureIso(days: number, hourUtc = 12) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function eventPayload(overrides: Partial<EventPayload> = {}): EventPayload {
  const id = uid("ev");
  return {
    title: `E2E мероприятие ${id}`,
    slug: id.toLowerCase(),
    event_type: "meetup",
    status: "registration_open",
    venue_id: "ven-bsu-01",
    start_time: futureIso(30, 14),
    end_time: futureIso(30, 16),
    capacity_limit: 20,
    waitlist_enabled: true,
    description: "Создано автотестом ЛР9",
    tags: ["e2e"],
    cover: "networking",
    ...overrides,
  };
}

export interface NewUser {
  fullName: string;
  email: string;
  password: string;
}

export function newUser(): NewUser {
  const id = uid("user");
  return { fullName: "Тест Плейрайт", email: `${id}@example.com`, password: `e2e-${id.slice(-5)}-2026` };
}
