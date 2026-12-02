import { newUser } from "../../data/factories";
import { schemaErrors, ticketSchema } from "../../data/schemas";
import { expect, test } from "../../fixtures/test";

/** Интеграционные тесты API записи: идемпотентность, лист ожидания, отмена, права на билет. */
test.describe("API: запись и билеты", { tag: "@api" }, () => {
  test("API-20 POST /registrations — 201, повтор с тем же Idempotency-Key возвращает тот же билет", async ({ api, freshUser, createEvent }) => {
    const event = await createEvent();
    const headers = { "Idempotency-Key": crypto.randomUUID() };
    const token = freshUser.session.access_token;

    const first = await api.post(`/events/${event.id}/registrations`, { join_waitlist: true }, token, headers);
    const repeat = await api.post(`/events/${event.id}/registrations`, { join_waitlist: true }, token, headers);

    expect(first.status()).toBe(201);
    const ticket = await first.json();
    expect(schemaErrors(ticketSchema, ticket)).toEqual([]);
    expect(ticket.status).toBe("registered");
    expect((await repeat.json()).id).toBe(ticket.id);
    expect((await api.event(event.id)).registered_count).toBe(1);
  });

  test("API-21 повторная запись с новым ключом — 409 ALREADY_REGISTERED", async ({ api, freshUser, createEvent }) => {
    const event = await createEvent();
    await api.registerFor(freshUser.session.access_token, event.id);

    const again = await api.post(`/events/${event.id}/registrations`, { join_waitlist: true }, freshUser.session.access_token, { "Idempotency-Key": crypto.randomUUID() });
    expect(again.status()).toBe(409);
    expect((await again.json()).code).toBe("ALREADY_REGISTERED");
  });

  test("API-22 квота исчерпана: без листа ожидания 409, с ним — waitlisted", async ({ api, freshUser, createEvent }) => {
    const event = await createEvent({ capacity_limit: 1 });
    const first = newUser();
    await api.registerFor((await api.signUp(first.fullName, first.email, first.password)).access_token, event.id);

    const token = freshUser.session.access_token;
    const noQueue = await api.post(`/events/${event.id}/registrations`, { join_waitlist: false }, token, { "Idempotency-Key": crypto.randomUUID() });
    expect(noQueue.status()).toBe(409);
    expect((await noQueue.json()).code).toBe("QUOTA_EXHAUSTED");

    const queued = await api.registerFor(token, event.id);
    expect(queued.status).toBe("waitlisted");
  });

  test("API-23 DELETE /tickets/{id} идемпотентен: повторная отмена — снова 204, состояние не меняется", async ({ api, freshUser, createEvent }) => {
    const event = await createEvent();
    const token = freshUser.session.access_token;
    const ticket = await api.registerFor(token, event.id);

    expect((await api.delete(`/tickets/${ticket.id}`, token)).status()).toBe(204);
    expect((await api.delete(`/tickets/${ticket.id}`, token)).status()).toBe(204);
    const [after] = await api.myTickets(token);
    expect(after.status).toBe("cancelled");
    expect((await api.event(event.id)).registered_count).toBe(0);
  });

  test("API-24 чужой билет: 403 на чтение и отмену", async ({ api, freshUser, createEvent }) => {
    const event = await createEvent();
    const ticket = await api.registerFor(freshUser.session.access_token, event.id);
    const stranger = newUser();
    const strangerToken = (await api.signUp(stranger.fullName, stranger.email, stranger.password)).access_token;

    expect((await api.get(`/tickets/${ticket.id}`, strangerToken)).status()).toBe(403);
    const cancel = await api.delete(`/tickets/${ticket.id}`, strangerToken);
    expect(cancel.status()).toBe(403);
    expect((await cancel.json()).code).toBe("FORBIDDEN");
  });

  test("API-25 регистрация на закрытое мероприятие — 409 REGISTRATION_CLOSED", async ({ api, freshUser }) => {
    const response = await api.post("/events/ev-security-ctf-2026/registrations", { join_waitlist: true }, freshUser.session.access_token, { "Idempotency-Key": crypto.randomUUID() });

    expect(response.status()).toBe(409);
    expect((await response.json()).code).toBe("REGISTRATION_CLOSED");
  });
});
