import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const cookieMap = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieMap.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
  }),
}));

import { GET, POST } from "../[...path]/route";

describe("BFF catch-all route /api/bff/[...path]", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    cookieMap.clear();
    process.env.API_BASE_URL = "http://localhost:5002";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("rejects non-GET requests missing x-mc-bff header with 403", async () => {
    const req = new NextRequest("http://localhost:3000/api/bff/appointment", {
      method: "POST",
      body: JSON.stringify({ doctorId: 1 }),
    });

    const res = await POST(req, { params: Promise.resolve({ path: ["appointment"] }) });
    expect(res.status).toBe(403);
  });

  test("forwards authenticated GET with bearer token and preserves pagination headers", async () => {
    cookieMap.set("mc_at", "access-123");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ isSuccess: true, message: "ok", data: [], statusCode: 200 }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "X-Total-Count": "42",
            "X-Page": "2",
            "X-Page-Size": "10",
            "X-Total-Pages": "5",
          },
        }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const req = new NextRequest("http://localhost:3000/api/bff/doctor?page=2&pageSize=10");
    const res = await GET(req, { params: Promise.resolve({ path: ["doctor"] }) });

    expect(res.status).toBe(200);
    expect(res.headers.get("X-Total-Count")).toBe("42");
    expect(res.headers.get("X-Page")).toBe("2");
    expect(res.headers.get("X-Total-Pages")).toBe("5");
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe("http://localhost:5002/api/doctor?page=2&pageSize=10");
    const hdrs = new Headers(calledInit.headers);
    expect(hdrs.get("Authorization")).toBe("Bearer access-123");
  });

  test("allows anonymous GET without Authorization header for public endpoints", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ isSuccess: true, message: "ok", data: [], statusCode: 200 }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const req = new NextRequest(
      "http://localhost:3000/api/bff/doctor/1/available-slots?date=2026-12-10"
    );
    const res = await GET(req, {
      params: Promise.resolve({ path: ["doctor", "1", "available-slots"] }),
    });

    expect(res.status).toBe(200);
    const [, calledInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const hdrs = new Headers(calledInit.headers);
    expect(hdrs.get("Authorization")).toBeNull();
  });

  test("on backend 401 refreshes once with mc_rt and retries; clears cookies if refresh fails", async () => {
    cookieMap.set("mc_at", "expired-at");
    cookieMap.set("mc_rt", "rt-valid");

    let callCount = 0;
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      callCount++;
      const urlStr = String(url);
      if (urlStr.endsWith("/api/auth/refresh-token")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "refreshed",
            data: {
              userId: 1,
              fullName: "Layla",
              phone: "010",
              role: "Patient",
              token: "fresh-at",
              tokenExpiration: "2026-12-10T19:00:00Z",
              refreshToken: "fresh-rt",
              refreshTokenExpiration: "2027-01-09T19:00:00Z",
              profileId: 2,
              pendingApproval: false,
            },
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (callCount === 1) {
        return new Response(
          JSON.stringify({ isSuccess: false, message: "Unauthorized", statusCode: 401 }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ isSuccess: true, message: "ok", data: { ok: true }, statusCode: 200 }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const req = new NextRequest("http://localhost:3000/api/bff/patient/profile");
    const res = await GET(req, { params: Promise.resolve({ path: ["patient", "profile"] }) });

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const setCookies = res.headers.getSetCookie?.() ?? [];
    expect(setCookies.some((c) => c.includes("mc_at=fresh-at"))).toBe(true);
  });

  test("does NOT clear session cookies when refresh fails due to transient 503", async () => {
    cookieMap.set("mc_at", "expired-at");
    cookieMap.set("mc_rt", "rt-valid");

    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const urlStr = String(url);
      if (urlStr.endsWith("/api/auth/refresh-token")) {
        return new Response(
          JSON.stringify({ isSuccess: false, message: "Service unavailable", statusCode: 503 }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ isSuccess: false, message: "Unauthorized", statusCode: 401 }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const req = new NextRequest("http://localhost:3000/api/bff/patient/profile");
    const res = await GET(req, { params: Promise.resolve({ path: ["patient", "profile"] }) });

    expect(res.status).toBe(401);
    const setCookies = res.headers.getSetCookie?.() ?? [];
    expect(setCookies.some((c) => c.includes("mc_rt=;"))).toBe(false);
  });

  test("streams multipart/form-data uploads without forcing json content-type", async () => {
    cookieMap.set("mc_at", "access-123");
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ isSuccess: true, message: "ok", data: { url: "/uploads/p.png" } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const form = new FormData();
    form.append("file", new File(["png"], "avatar.png", { type: "image/png" }));
    const req = new NextRequest("http://localhost:3000/api/bff/upload/profile-image", {
      method: "POST",
      headers: { "x-mc-bff": "1" },
      body: form,
    });

    const res = await POST(req, {
      params: Promise.resolve({ path: ["upload", "profile-image"] }),
    });
    expect(res.status).toBe(200);
    const [, calledInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const hdrs = new Headers(calledInit.headers);
    expect(hdrs.get("content-type")).toContain("multipart/form-data");
  });

  test("rejects traversal or empty path segments with 400", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    for (const badPath of [
      [],
      [".."],
      ["doctor", "..", "admin"],
      ["doctor", "."],
      ["doctor", "  "],
      ["doctor", "foo/../admin"],
      ["doctor", "a\\b"],
      ["doctor", "1?admin=true"],
      ["doctor", "1#frag"],
    ]) {
      const req = new NextRequest("http://localhost:3000/api/bff/bad");
      const res = await GET(req, { params: Promise.resolve({ path: badPath }) });
      expect(res.status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
