import { describe, expect, it, vi } from "vitest";
import { ApiError, createClient, newKey, type TokenStore } from "@/lib/api";

const tokens = (access: string | null = "a-1"): TokenStore => ({
  getAccess: () => access,
  getRefresh: () => null,
  save: vi.fn(),
  clear: vi.fn(),
});

describe("api client: error pages, public calls, verbs", () => {
  it("builds a problem from a non-JSON error page", async () => {
    const client = createClient(tokens(), vi.fn().mockResolvedValue(new Response("<html>bad gateway</html>", { status: 502, statusText: "Bad Gateway" })));
    await expect(client.get("/events", { base: "http://api" })).rejects.toMatchObject({ status: 502, code: "HTTP_502", message: "Bad Gateway" });
  });

  it("does not send Authorization for public calls (auth: false)", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    await createClient(tokens(), fetcher).post("/auth/login", { email: "a@b.by" }, { auth: false, base: "http://api" });
    expect((fetcher.mock.calls[0][1].headers as Headers).has("Authorization")).toBe(false);
  });

  it("put and patch send the method and JSON body", async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response("{}", { status: 200 }));
    const client = createClient(tokens(), fetcher);
    await client.put("/events/e", { a: 1 }, { base: "http://api" });
    await client.patch("/me", { b: 2 }, { base: "http://api" });
    expect(fetcher.mock.calls.map((c) => [c[1].method, c[1].body])).toEqual([["PUT", '{"a":1}'], ["PATCH", '{"b":2}']]);
  });
});

describe("newKey", () => {
  it("creates unique idempotency keys", () => {
    const keys = new Set(Array.from({ length: 50 }, () => newKey()));
    expect(keys.size).toBe(50);
  });
});
