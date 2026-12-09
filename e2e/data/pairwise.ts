import type { EventPayload } from "./factories";

/**
 * Попарное (all-pairs) покрытие формы мероприятия: Формат (5) × Статус (5) × Площадка (5) ×
 * Лист ожидания (2) × Обложка (4). Полный перебор — 1000 комбинаций; 28 строк ниже покрывают
 * каждую пару значений любых двух полей хотя бы один раз. Набор построен жадным алгоритмом
 * (скрипт в docs/testing/test-cases.md, раздел 3) и проверяется тестом API-27.
 */
type Row = Pick<EventPayload, "event_type" | "status" | "venue_id" | "waitlist_enabled" | "cover">;

const t = (event_type: Row["event_type"], status: Row["status"], venue: number, waitlist_enabled: boolean, cover: string): Row => ({
  event_type,
  status,
  venue_id: `ven-bsu-0${venue}`,
  waitlist_enabled,
  cover,
});

export const eventFormPairs: Row[] = [
  t("meetup", "draft", 1, true, "ai"),
  t("meetup", "registration_open", 2, false, "hackathon"),
  t("hackathon", "draft", 3, false, "design"),
  t("hackathon", "registration_open", 4, true, "networking"),
  t("workshop", "registration_closed", 1, false, "networking"),
  t("workshop", "completed", 2, true, "design"),
  t("lecture", "registration_closed", 3, true, "hackathon"),
  t("lecture", "completed", 4, false, "ai"),
  t("networking", "cancelled", 5, true, "ai"),
  t("meetup", "registration_closed", 5, false, "design"),
  t("meetup", "cancelled", 3, false, "networking"),
  t("networking", "draft", 2, false, "networking"),
  t("hackathon", "registration_closed", 2, true, "ai"),
  t("hackathon", "completed", 1, true, "hackathon"),
  t("workshop", "draft", 4, true, "hackathon"),
  t("workshop", "registration_open", 3, true, "ai"),
  t("lecture", "registration_open", 1, true, "design"),
  t("lecture", "draft", 5, true, "networking"),
  t("networking", "registration_closed", 4, true, "design"),
  t("hackathon", "cancelled", 5, true, "hackathon"),
  t("lecture", "cancelled", 2, true, "design"),
  t("networking", "completed", 3, true, "hackathon"),
  t("meetup", "completed", 4, true, "networking"),
  t("workshop", "registration_open", 5, true, "ai"),
  t("workshop", "cancelled", 1, true, "ai"),
  t("networking", "registration_open", 1, true, "ai"),
  t("meetup", "completed", 5, true, "ai"),
  t("meetup", "cancelled", 4, true, "ai"),
];
