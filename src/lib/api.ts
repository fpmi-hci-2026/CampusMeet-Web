import { API_BASE } from "./config";
import type { ApiProblem, AuthResponse } from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  errors?: Record<string, string>;

  constructor(problem: ApiProblem) {
    super(problem.message);
    this.name = "ApiError";
    this.status = problem.status;
    this.code = problem.code;
    this.errors = problem.errors;
  }
}

export interface TokenStore {
  getAccess(): string | null;
  getRefresh(): string | null;
  save(auth: AuthResponse): void;
  clear(): void;
}

const ACCESS_KEY = "cm.access";
const REFRESH_KEY = "cm.refresh";
const USER_KEY = "cm.user";

export const browserTokens: TokenStore = {
  getAccess: () => (typeof window === "undefined" ? null : window.localStorage.getItem(ACCESS_KEY)),
  getRefresh: () => (typeof window === "undefined" ? null : window.localStorage.getItem(REFRESH_KEY)),
  save(auth) {
    window.localStorage.setItem(ACCESS_KEY, auth.access_token);
    window.localStorage.setItem(REFRESH_KEY, auth.refresh_token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  },
  clear() {
    [ACCESS_KEY, REFRESH_KEY, USER_KEY].forEach((key) => window.localStorage.removeItem(key));
  },
};

export function storedUser() {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.localStorage.getItem(USER_KEY) ?? "null");
  } catch {
    return null;
  }
}

const NETWORK_PROBLEM: ApiProblem = {
  status: 0,
  code: "NETWORK_ERROR",
  message: "Сервер CampusMeet недоступен. Проверьте подключение и повторите попытку.",
};

async function toProblem(response: Response): Promise<ApiProblem> {
  try {
    const body = await response.json();
    return { status: response.status, code: body.code ?? "HTTP_" + response.status, message: body.message ?? body.detail ?? response.statusText, errors: body.errors };
  } catch {
    return { status: response.status, code: "HTTP_" + response.status, message: response.statusText || "Ошибка сервера" };
  }
}

type Options = Omit<RequestInit, "body"> & { body?: unknown; auth?: boolean; base?: string };

/**
 * Thin fetch wrapper: JSON in/out, Bearer token, unified ApiError,
 * one transparent refresh-and-retry when the access token has expired.
 */
export function createClient(tokens: TokenStore, fetcher: typeof fetch = (...args) => fetch(...args)) {
  let refreshing: Promise<boolean> | null = null;

  async function refresh(base: string): Promise<boolean> {
    const token = tokens.getRefresh();
    if (!token) return false;
    refreshing ??= (async () => {
      try {
        const res = await fetcher(base + "/auth/refresh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: token }),
        });
        if (!res.ok) {
          tokens.clear();
          return false;
        }
        tokens.save(await res.json());
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => (refreshing = null), 0);
      }
    })();
    return refreshing;
  }

  async function request<T>(path: string, options: Options = {}, retried = false): Promise<T> {
    const { body, auth = true, base = API_BASE, headers, ...rest } = options;
    const finalHeaders = new Headers(headers);
    if (body !== undefined) finalHeaders.set("Content-Type", "application/json");
    const access = auth ? tokens.getAccess() : null;
    if (access) finalHeaders.set("Authorization", "Bearer " + access);
    let response: Response;
    try {
      response = await fetcher(base + path, { ...rest, headers: finalHeaders, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new ApiError(NETWORK_PROBLEM);
    }
    if (response.status === 401 && access && !retried) {
      const problem = await toProblem(response.clone());
      if (problem.code === "TOKEN_EXPIRED" && (await refresh(base))) {
        return request<T>(path, options, true);
      }
      if (["TOKEN_EXPIRED", "SESSION_REVOKED", "INVALID_TOKEN"].includes(problem.code)) tokens.clear();
      throw new ApiError(problem);
    }
    if (!response.ok) throw new ApiError(await toProblem(response));
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  return {
    request,
    get: <T,>(path: string, options?: Options) => request<T>(path, { ...options, method: "GET" }),
    post: <T,>(path: string, body?: unknown, options?: Options) => request<T>(path, { ...options, method: "POST", body }),
    put: <T,>(path: string, body?: unknown, options?: Options) => request<T>(path, { ...options, method: "PUT", body }),
    patch: <T,>(path: string, body?: unknown, options?: Options) => request<T>(path, { ...options, method: "PATCH", body }),
    del: <T,>(path: string, options?: Options) => request<T>(path, { ...options, method: "DELETE" }),
  };
}

export const api = createClient(browserTokens);
export const swrFetcher = <T,>(path: string) => api.get<T>(path);

/** Idempotency / client keys. crypto.randomUUID exists only in secure contexts (HTTPS, localhost). */
export function newKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
