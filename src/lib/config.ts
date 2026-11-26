/** Browser-side API base (public). */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");

/** Server-side API base: inside Docker the API is reachable by service name. */
export const SERVER_API_BASE = (process.env.API_INTERNAL_URL ?? API_BASE).replace(/\/$/, "");
