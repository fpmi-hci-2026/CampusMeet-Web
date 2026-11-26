import { describe, expect, it, vi } from "vitest";
import { ApiError, createClient, type TokenStore } from "@/lib/api";
import type { AuthResponse } from "@/lib/types";

function memoryTokens(access: string | null = "old-access", refresh: string | null = "refresh-1"): TokenStore & { state: { access: string | null; refresh: string | null } } {
  const state = { access, refresh };
  return {
    state,
    getAccess: () => state.access,
    getRefresh: () => state.refresh,
    save: (auth: AuthResponse) => {
      state.access = auth.access_token;
      state.refresh = auth.refresh_token;
    },
    clear: () => {
      state.access = null;
      state.refresh = null;
    },
  };
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("api client", () => {
  it("sends bearer token and JSON body", async () => {
    const fetcher = vi.fn().mockResolvedValue(json(200, { ok: true }));
    const client = createClient(memoryTokens(), fetcher);
    await client.post("/x", { a: 1 }, { base: "http://api" });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://api/x");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer old-access");
    expect(init.body).toBe('{"a":1}');
  });

  it("refreshes once on TOKEN_EXPIRED and retries", async () => {
    const tokens = memoryTokens();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json(401, { code: "TOKEN_EXPIRED", message: "expired" }))
      .mockResolvedValueOnce(json(200, { access_token: "new-access", refresh_token: "refresh-2", user: {} }))
      .mockResolvedValueOnce(json(200, { id: "me" }));
    const client = createClient(tokens, fetcher);
    await expect(client.get("/me", { base: "http://api" })).resolves.toEqual({ id: "me" });
    expect(fetcher.mock.calls[1][0]).toBe("http://api/auth/refresh");
    expect(new Headers(fetcher.mock.calls[2][1].headers).get("Authorization")).toBe("Bearer new-access");
    expect(tokens.state.refresh).toBe("refresh-2");
  });

  it("clears tokens when the session was revoked", async () => {
    const tokens = memoryTokens();
    const client = createClient(tokens, vi.fn().mockResolvedValue(json(401, { code: "SESSION_REVOKED", message: "revoked" })));
    await expect(client.get("/me", { base: "http://api" })).rejects.toMatchObject({ code: "SESSION_REVOKED", status: 401 });
    expect(tokens.state.access).toBeNull();
  });

  it("maps validation problems and network failures to ApiError", async () => {
    const client = createClient(memoryTokens(null, null), vi.fn().mockResolvedValue(json(422, { code: "VALIDATION_ERROR", message: "bad", errors: { email: "Некорректный email" } })));
    const error = (await client.post("/auth/register", {}, { base: "http://api" }).catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.errors?.email).toBe("Некорректный email");
    const offline = createClient(memoryTokens(), vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(offline.get("/events", { base: "http://api" })).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("returns undefined for 204", async () => {
    const client = createClient(memoryTokens(), vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(client.del("/tickets/1", { base: "http://api" })).resolves.toBeUndefined();
  });
});

describe("newKey", () => {
  it("works without crypto.randomUUID (insecure HTTP context)", async () => {
    const { newKey } = await import("@/lib/api");
    const original = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
    try {
      const a = newKey();
      expect(a).toMatch(/^[0-9a-f]{32}$/);
      expect(newKey()).not.toBe(a);
    } finally {
      Object.defineProperty(crypto, "randomUUID", { value: original, configurable: true });
    }
  });
});
