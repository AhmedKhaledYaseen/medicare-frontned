import { afterEach, describe, expect, test, vi } from "vitest";

const cookieMap = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieMap.has(name) ? { name, value: cookieMap.get(name)! } : undefined,
  }),
}));

import { POST } from "../logout/route";

describe("POST /api/session/logout", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    cookieMap.clear();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("refreshes when access token is missing but refresh token exists, then revokes via /api/auth/logout", async () => {
    cookieMap.set("mc_rt", "rt-valid-123");

    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.endsWith("/api/auth/refresh-token")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: {
              userId: 1,
              fullName: "Nadia",
              phone: "01090000020",
              role: "Patient",
              token: "fresh-at-999",
              tokenExpiration: "2099-01-01T00:00:00Z",
              refreshToken: "fresh-rt-999",
              refreshTokenExpiration: "2099-02-01T00:00:00Z",
              profileId: 1,
              pendingApproval: false,
            },
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/auth/logout")) {
        return new Response(
          JSON.stringify({ isSuccess: true, message: "logged out", data: null, statusCode: 200 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("{}", { status: 404 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await POST();
    expect(res.status).toBe(200);

    const logoutCall = fetchMock.mock.calls.find(([u]) =>
      String(u).endsWith("/api/auth/logout")
    );
    expect(logoutCall).toBeDefined();
    const [, init] = logoutCall as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get("Authorization")).toBe(
      "Bearer fresh-at-999"
    );
  });
});
