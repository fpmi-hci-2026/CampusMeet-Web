import Ajv, { type JSONSchemaType, type ValidateFunction } from "ajv";

/**
 * JSON-схемы ответов API (подмножество OpenAPI `api/openapi.lab8.json` сервера):
 * проверяются обязательные поля и типы, лишние поля допускаются (обратная совместимость).
 */
const ajv = new Ajv({ allErrors: true, strict: false });

const iso = { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}" } as const;

export const problemSchema = {
  type: "object",
  required: ["status", "code", "message", "detail"],
  properties: {
    status: { type: "integer", minimum: 400, maximum: 599 },
    code: { type: "string", pattern: "^[A-Z_]+$" },
    message: { type: "string", minLength: 1 },
    detail: { type: "string" },
    errors: { type: "object", additionalProperties: { type: "string" } },
  },
} as const;

export const eventSchema = {
  type: "object",
  required: ["id", "title", "slug", "event_type", "status", "venue_id", "start_time", "end_time", "capacity_limit", "version", "free_spots", "registered_count", "waitlist_count", "tags", "can_manage"],
  properties: {
    id: { type: "string", minLength: 1 },
    title: { type: "string", minLength: 3 },
    slug: { type: "string", pattern: "^[a-z0-9-]+$" },
    event_type: { enum: ["meetup", "hackathon", "workshop", "lecture", "networking"] },
    status: { enum: ["draft", "published", "registration_open", "registration_closed", "ongoing", "completed", "cancelled"] },
    venue_id: { type: "string" },
    start_time: iso,
    end_time: iso,
    capacity_limit: { type: "integer", minimum: 1 },
    version: { type: "integer", minimum: 1 },
    free_spots: { type: "integer", minimum: 0 },
    registered_count: { type: "integer", minimum: 0 },
    waitlist_count: { type: "integer", minimum: 0 },
    tags: { type: "array", items: { type: "string" } },
    can_manage: { type: "boolean" },
  },
} as const;

export const eventPageSchema = {
  type: "object",
  required: ["items", "total", "page", "limit"],
  properties: {
    items: { type: "array", items: eventSchema },
    total: { type: "integer", minimum: 0 },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 100 },
  },
} as const;

export const authSchema = {
  type: "object",
  required: ["access_token", "refresh_token", "token_type", "expires_in", "session_id", "user"],
  properties: {
    access_token: { type: "string", pattern: "^[\\w-]+\\.[\\w-]+\\.[\\w-]+$" },
    refresh_token: { type: "string", minLength: 20 },
    token_type: { const: "Bearer" },
    expires_in: { type: "integer", minimum: 60 },
    session_id: { type: "string" },
    user: {
      type: "object",
      required: ["id", "email", "full_name", "role"],
      properties: { id: { type: "string" }, email: { type: "string" }, full_name: { type: "string" }, role: { type: "string" } },
    },
  },
} as const;

export const ticketSchema = {
  type: "object",
  required: ["id", "event_id", "status", "ticket_code"],
  properties: {
    id: { type: "string" },
    event_id: { type: "string" },
    status: { enum: ["registered", "waitlisted", "checked_in", "cancelled", "no_show"] },
    ticket_code: { type: "string", minLength: 4 },
    qr_payload: { type: ["string", "null"] },
  },
} as const;

export const healthSchema = {
  type: "object",
  required: ["status", "version", "database", "timestamp"],
  properties: { status: { const: "ok" }, version: { type: "string" }, database: { const: "connected" }, timestamp: iso },
} as const;

const cache = new Map<object, ValidateFunction>();

/** Проверить объект по схеме; возвращает список ошибок (пустой — всё верно), удобно для expect(...).toEqual([]). */
export function schemaErrors(schema: object, data: unknown): string[] {
  let validate = cache.get(schema);
  if (!validate) {
    validate = ajv.compile(schema as JSONSchemaType<unknown>);
    cache.set(schema, validate);
  }
  return validate(data) ? [] : (validate.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`);
}
