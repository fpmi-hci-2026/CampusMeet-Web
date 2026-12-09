import { env } from "../../config/env";
import { eventPayload, uid } from "../../data/factories";
import { eventFormPairs } from "../../data/pairwise";
import { eventPageSchema, eventSchema, problemSchema, schemaErrors } from "../../data/schemas";
import { expect, test } from "../../fixtures/test";
import type { ApiEvent } from "../../fixtures/api-client";

/** Интеграционные тесты API мероприятий: каталог, фильтры, пагинация, CRUD с If-Match, права. */
test.describe("API: мероприятия", { tag: "@api" }, () => {
  test("API-09 GET /events — схема списка и постраничная обработка без пересечений", async ({ api }) => {
    const first = await api.get("/events", undefined, { limit: 3, page: 1 });
    const second = await api.get("/events", undefined, { limit: 3, page: 2 });
    expect(first.status()).toBe(200);

    const one = await first.json();
    const two = await second.json();
    expect(schemaErrors(eventPageSchema, one)).toEqual([]);
    expect(one).toMatchObject({ page: 1, limit: 3 });
    expect(one.items).toHaveLength(3);
    expect(two.total).toBe(one.total);
    const ids = new Set(one.items.map((e: ApiEvent) => e.id));
    expect(two.items.some((e: ApiEvent) => ids.has(e.id))).toBe(false);
  });

  test("API-10 GET /events — фильтры по формату, теме и доступности", async ({ api }) => {
    const hackathons = (await (await api.get("/events", undefined, { event_type: "hackathon" })).json()).items as ApiEvent[];
    const ai = (await (await api.get("/events", undefined, { tag: "ai" })).json()).items as ApiEvent[];
    const open = (await (await api.get("/events", undefined, { only_available: true })).json()).items as ApiEvent[];

    expect(hackathons.length).toBeGreaterThan(0);
    expect(hackathons.every((e) => e.event_type === "hackathon")).toBe(true);
    expect(ai.every((e) => e.tags.includes("ai"))).toBe(true);
    expect(open.every((e) => e.status === "registration_open")).toBe(true);
  });

  /** Граничные значения параметра limit (1…100). */
  for (const [limit, status] of [[0, 422], [1, 200], [100, 200], [101, 422]] as const) {
    test(`API-11 GET /events?limit=${limit} → ${status}`, async ({ api }) => {
      const response = await api.get("/events", undefined, { limit });

      expect(response.status()).toBe(status);
      if (status === 422) expect(schemaErrors(problemSchema, await response.json())).toEqual([]);
    });
  }

  test("API-12 GET /events/{id} — 404 для неизвестного и для чужого черновика", async ({ api, createEvent }) => {
    const draft = await createEvent({ status: "draft" });

    const unknown = await api.get(`/events/${uid("ev-missing")}`);
    const anonymousDraft = await api.get(`/events/${draft.id}`);

    expect(unknown.status()).toBe(404);
    expect(schemaErrors(problemSchema, await unknown.json())).toEqual([]);
    expect(anonymousDraft.status()).toBe(404);
  });

  test("API-13 POST /events — 201, Location и ETag; 401 без токена; 403 для участника", async ({ api, organizerSession, freshUser }) => {
    const payload = eventPayload({ status: "draft" });

    expect((await api.post("/events", payload)).status()).toBe(401);
    const forbidden = await api.post("/events", payload, freshUser.session.access_token);
    expect(forbidden.status()).toBe(403);
    expect((await forbidden.json()).code).toBe("FORBIDDEN");

    const created = await api.post("/events", payload, organizerSession.access_token);
    expect(created.status()).toBe(201);
    const event = await created.json();
    try {
      expect(schemaErrors(eventSchema, event)).toEqual([]);
      expect(created.headers()["location"]).toBe(`/api/v1/events/${event.id}`);
      expect(created.headers()["etag"]).toBe('"1"');
      expect(event).toMatchObject({ title: payload.title, status: "draft", version: 1, can_manage: true });
    } finally {
      await api.removeEvent(organizerSession.access_token, event.id, payload);
    }
  });

  /** Невалидные тела мероприятия → 422 с ошибкой у конкретного поля. */
  const invalidEvents = [
    { name: "вместимость 0", patch: { capacity_limit: 0 }, field: "capacity_limit" },
    { name: "вместимость 5001", patch: { capacity_limit: 5001 }, field: "capacity_limit" },
    { name: "slug с кириллицей", patch: { slug: "митап" }, field: "slug" },
    { name: "11 тем (граница 10)", patch: { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, field: "tags" },
    { name: "неизвестный формат", patch: { event_type: "party" }, field: "event_type" },
  ];
  for (const { name, patch, field } of invalidEvents) {
    test(`API-14 POST /events — 422 (${name})`, async ({ api, organizerSession }) => {
      const response = await api.post("/events", { ...eventPayload(), ...patch }, organizerSession.access_token);

      expect(response.status()).toBe(422);
      expect(Object.keys((await response.json()).errors)).toContain(field);
    });
  }

  test("API-15 POST /events — 422 INVALID_INTERVAL, если окончание не позже начала", async ({ api, organizerSession }) => {
    const payload = eventPayload();
    const response = await api.post("/events", { ...payload, end_time: payload.start_time }, organizerSession.access_token);

    expect(response.status()).toBe(422);
    expect((await response.json()).code).toBe("INVALID_INTERVAL");
  });

  test("API-16 PUT /events/{id} — 428 без If-Match, 412 при устаревшей версии, 200 при актуальной", async ({ api, organizerSession, createEvent }) => {
    const event = await createEvent({ status: "draft" });
    const payload = eventPayload({ title: `${event.title} v2`, slug: event.slug, status: "draft" });
    const token = organizerSession.access_token;

    expect((await api.put(`/events/${event.id}`, payload, token)).status()).toBe(428);
    expect((await api.put(`/events/${event.id}`, payload, token, { "If-Match": '"99"' })).status()).toBe(412);

    const ok = await api.put(`/events/${event.id}`, payload, token, { "If-Match": '"1"' });
    expect(ok.status()).toBe(200);
    expect(ok.headers()["etag"]).toBe('"2"');
    const stale = await api.put(`/events/${event.id}`, payload, token, { "If-Match": '"1"' });
    expect(stale.status()).toBe(412);
    expect((await stale.json()).code).toBe("VERSION_CONFLICT");
  });

  test("API-17 DELETE /events/{id} — идемпотентность удаления черновика и 409 для опубликованного", async ({ api, organizerSession, createEvent }) => {
    const token = organizerSession.access_token;
    const draft = await createEvent({ status: "draft" });
    const published = await createEvent({ status: "registration_open" });

    expect((await api.delete(`/events/${draft.id}`, token)).status()).toBe(204);
    // Повтор не меняет состояние: ресурса уже нет — 404, ничего другого не удалено.
    expect((await api.delete(`/events/${draft.id}`, token)).status()).toBe(404);
    expect((await api.get(`/events/${published.id}`)).status()).toBe(200);

    const conflict = await api.delete(`/events/${published.id}`, token);
    expect(conflict.status()).toBe(409);
    expect((await conflict.json()).code).toBe("NOT_A_DRAFT");
  });

  test("API-26 [BUG-10] DELETE черновика: вместе с программой — 204, с билетами — 409 HAS_TICKETS", { tag: "@bug" }, async ({ api, organizerSession, freshUser, createEvent }) => {
    const token = organizerSession.access_token;
    const withProgramme = await createEvent({ status: "draft" });
    const item = { title: "Открытие", room: "512", start_time: withProgramme.start_time, end_time: withProgramme.end_time };
    expect((await api.put(`/events/${withProgramme.id}/schedule`, { items: [item] }, token)).status()).toBe(200);

    expect((await api.delete(`/events/${withProgramme.id}`, token)).status()).toBe(204);
    expect((await api.get(`/events/${withProgramme.id}/schedule`)).status()).toBe(404);

    const withTickets = await createEvent({ status: "registration_open" });
    await api.registerFor(freshUser.session.access_token, withTickets.id);
    const draft = await api.updateEvent(token, withTickets.id, eventPayload({ title: withTickets.title, slug: withTickets.slug, status: "draft" }), withTickets.version);
    const conflict = await api.delete(`/events/${draft.id}`, token);
    expect(conflict.status()).toBe(409);
    expect((await conflict.json()).code).toBe("HAS_TICKETS");
  });

  test("API-27 попарное покрытие формы мероприятия: 28 комбинаций полей вместо 1000", async ({ api, organizerSession, createEvent }) => {
    for (const [index, row] of eventFormPairs.entries()) {
      await test.step(`${index + 1}. ${row.event_type} / ${row.status} / ${row.venue_id} / waitlist=${row.waitlist_enabled} / ${row.cover}`, async () => {
        const created = await createEvent(row);
        const saved = await api.event(created.id, organizerSession.access_token);
        expect(saved).toMatchObject(row);
        expect(schemaErrors(eventSchema, saved)).toEqual([]);
      });
    }
  });

  test("API-18 [BUG-01] поиск: символы % и _ ищутся буквально, а не как шаблон LIKE", { tag: "@bug" }, async ({ api, createEvent }) => {
    const word = uid("Скидка");
    await createEvent({ title: `Распродажа ${word} 100% честно` });

    const percent = await (await api.get("/events", undefined, { q: "%" })).json();
    const underscore = await (await api.get("/events", undefined, { q: "_" })).json();
    const literal = await (await api.get("/events", undefined, { q: `${word} 100%` })).json();

    expect(underscore.total).toBe(0);
    const text = (e: ApiEvent & { description: string }) => [e.title, e.description, ...e.tags].join(" ");
    expect(percent.total).toBeGreaterThan(0);
    expect(percent.items.every((e: ApiEvent & { description: string }) => text(e).includes("%"))).toBe(true);
    expect(literal.total).toBe(1);
  });

  test("API-19 сервис отвечает на ключевые запросы быстрее 1 с (smoke производительности)", async ({ api }) => {
    for (const path of ["/health", "/events?limit=20", "/events/ev-hackathon-2026"]) {
      const started = Date.now();
      const response = await api.get(path);
      expect(response.status(), path).toBe(200);
      expect(Date.now() - started, `${env.apiURL}${path}`).toBeLessThan(1000);
    }
  });
});
