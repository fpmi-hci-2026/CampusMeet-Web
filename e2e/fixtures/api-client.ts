import type { APIRequestContext, APIResponse } from "@playwright/test";
import { env } from "../config/env";
import type { EventPayload } from "../data/factories";

export interface PublicUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  user: PublicUser;
}

export interface ApiEvent {
  id: string;
  title: string;
  slug: string;
  status: string;
  event_type: string;
  version: number;
  capacity_limit: number;
  registered_count: number;
  waitlist_count: number;
  free_spots: number;
  tags: string[];
  start_time: string;
  end_time: string;
  venue_id: string;
}

export interface ApiTicket {
  id: string;
  event_id: string;
  status: string;
  ticket_code: string;
}

export interface Venue {
  id: string;
  name: string;
  total_capacity: number;
}

/**
 * Клиент REST API для гибридных тестов: подготовка предусловий UI-тестов
 * (пользователи, мероприятия, билеты) и проверка постусловий без UI.
 * Методы бросают ошибку при неожиданном статусе — тест падает на подготовке, а не на UI.
 */
export class ApiClient {
  constructor(private readonly request: APIRequestContext, readonly base = env.apiURL) {}

  private url(path: string) {
    return this.base + path;
  }

  private static auth(token?: string): Record<string, string> {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private static async ok<T>(response: APIResponse, expected: number): Promise<T> {
    if (response.status() !== expected) {
      throw new Error(`API ${response.url()} → ${response.status()}, ожидали ${expected}: ${await response.text()}`);
    }
    return (response.status() === 204 ? undefined : await response.json()) as T;
  }

  // ---------------------------------------------------------------- raw calls (для API-тестов)
  get(path: string, token?: string, params?: Record<string, string | number | boolean>) {
    return this.request.get(this.url(path), { headers: ApiClient.auth(token), params });
  }

  post(path: string, data?: unknown, token?: string, headers: Record<string, string> = {}) {
    return this.request.post(this.url(path), { data, headers: { ...ApiClient.auth(token), ...headers } });
  }

  put(path: string, data: unknown, token?: string, headers: Record<string, string> = {}) {
    return this.request.put(this.url(path), { data, headers: { ...ApiClient.auth(token), ...headers } });
  }

  delete(path: string, token?: string) {
    return this.request.delete(this.url(path), { headers: ApiClient.auth(token) });
  }

  // ---------------------------------------------------------------- сценарные шаги
  async login(email: string, password: string): Promise<Session> {
    return ApiClient.ok<Session>(await this.post("/auth/login", { email, password }), 200);
  }

  async signUp(fullName: string, email: string, password: string): Promise<Session> {
    return ApiClient.ok<Session>(await this.post("/auth/register", { full_name: fullName, email, password }), 201);
  }

  async logout(token: string) {
    await ApiClient.ok(await this.post("/auth/logout", undefined, token), 204);
  }

  async venues(): Promise<Venue[]> {
    return ApiClient.ok<Venue[]>(await this.get("/venues"), 200);
  }

  async event(id: string, token?: string): Promise<ApiEvent> {
    return ApiClient.ok<ApiEvent>(await this.get(`/events/${id}`, token), 200);
  }

  async createEvent(token: string, payload: EventPayload): Promise<ApiEvent> {
    return ApiClient.ok<ApiEvent>(await this.post("/events", payload, token), 201);
  }

  async updateEvent(token: string, id: string, payload: EventPayload, version: number): Promise<ApiEvent> {
    return ApiClient.ok<ApiEvent>(await this.put(`/events/${id}`, payload, token, { "If-Match": `"${version}"` }), 200);
  }

  /**
   * Очистка после теста. Удалять можно только черновик, поэтому опубликованное мероприятие сначала
   * возвращается в черновик. Если на него уже записывались (409 HAS_TICKETS), оно отменяется —
   * так поступил бы организатор, и в афише оно больше не предлагает запись.
   * Возвращает, что сделано: "deleted" | "cancelled" | "missing".
   */
  async removeEvent(token: string, id: string, payload: EventPayload): Promise<"deleted" | "cancelled" | "missing"> {
    const current = await this.get(`/events/${id}`, token);
    if (current.status() === 404) return "missing";
    let event = (await current.json()) as ApiEvent;
    const same = { ...payload, title: event.title, slug: event.slug, start_time: event.start_time, end_time: event.end_time, capacity_limit: event.capacity_limit };
    if (event.status !== "draft") event = await this.updateEvent(token, id, { ...same, status: "draft" }, event.version);
    const response = await this.delete(`/events/${id}`, token);
    if (response.status() === 204 || response.status() === 404) return "deleted";
    const problem = await response.json();
    if (response.status() === 409 && problem.code === "HAS_TICKETS") {
      await this.updateEvent(token, id, { ...same, status: "cancelled" }, event.version);
      return "cancelled";
    }
    throw new Error(`Очистка мероприятия ${id}: DELETE → ${response.status()} ${JSON.stringify(problem)}`);
  }

  async registerFor(token: string, eventId: string): Promise<ApiTicket> {
    return ApiClient.ok<ApiTicket>(
      await this.post(`/events/${eventId}/registrations`, { join_waitlist: true }, token, { "Idempotency-Key": crypto.randomUUID() }),
      201,
    );
  }

  async myTickets(token: string): Promise<ApiTicket[]> {
    return (await ApiClient.ok<{ items: ApiTicket[] }>(await this.get("/me/tickets", token), 200)).items;
  }

  async cancelTicket(token: string, ticketId: string) {
    await ApiClient.ok(await this.delete(`/tickets/${ticketId}`, token), 204);
  }
}
