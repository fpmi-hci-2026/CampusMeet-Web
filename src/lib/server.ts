import "server-only";
import { SERVER_API_BASE } from "./config";

export type Loaded<T> = { ok: true; data: T } | { ok: false; status: number; message: string };

/** Server-side GET against the public API with short ISR caching. Never throws. */
export async function load<T>(path: string, revalidate = 15): Promise<Loaded<T>> {
  try {
    const res = await fetch(SERVER_API_BASE + path, { next: { revalidate }, headers: { Accept: "application/json" } });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { ok: false, status: res.status, message: body.message ?? res.statusText };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 0, message: "Сервер CampusMeet недоступен" };
  }
}
