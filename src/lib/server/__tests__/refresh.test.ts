import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { ApiResponse, AuthResponseDto } from "@/lib/api/types";
import { refreshWithSingleFlight } from "../refresh";
import { isTokenExpiringSoon } from "../session";

function makeJwt(expSecondsFromNow: number): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow })
  ).toString("base64url");
  return `${header}.${payload}.sig`;
}

const sampleAuth: AuthResponseDto = {
  userId: 10,
  fullName: "Layla Ahmed",
  phone: "01090000020",
  role: "Patient",
  token: "new-access-token",
  tokenExpiration: "2026-12-10T18:00:00Z",
  refreshToken: "new-refresh-token",
  refreshTokenExpiration: "2027-01-09T17:00:00Z",
  profileId: 4,
  pendingApproval: false,
};

describe("server auth single-flight refresh & jwt expiry", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.API_BASE_URL = "http://localhost:5002";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("concurrent calls with the same refresh token share a single backend request", async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const p1 = refreshWithSingleFlight("rt-1");
    const p2 = refreshWithSingleFlight("rt-1");
    const p3 = refreshWithSingleFlight("rt-1");

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const body: ApiResponse<AuthResponseDto> = {
      isSuccess: true,
      message: "Session refreshed",
      data: sampleAuth,
      statusCode: 200,
    };
    resolveFetch(
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
    expect(r1).toEqual({ ok: true, data: sampleAuth });
    expect(r2).toEqual({ ok: true, data: sampleAuth });
    expect(r3).toEqual({ ok: true, data: sampleAuth });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("subsequent call after first completes issues a new backend call", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: sampleAuth,
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await refreshWithSingleFlight("rt-2");
    await refreshWithSingleFlight("rt-2");

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("marks invalidToken=true on 401 and invalidToken=false on transient 503", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            isSuccess: false,
            message: "Invalid refresh token",
            data: null,
            statusCode: 401,
          }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockRejectedValueOnce(new Error("ECONNREFUSED"));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const first = await refreshWithSingleFlight("rt-bad");
    const second = await refreshWithSingleFlight("rt-transient");

    expect(first).toEqual({ ok: false, invalidToken: true });
    expect(second).toEqual({ ok: false, invalidToken: false });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("isTokenExpiringSoon detects missing, malformed, and <60s exp JWTs", () => {
    expect(isTokenExpiringSoon(undefined)).toBe(true);
    expect(isTokenExpiringSoon("not-a-jwt")).toBe(true);
    expect(isTokenExpiringSoon(makeJwt(30), 60)).toBe(true);
    expect(isTokenExpiringSoon(makeJwt(600), 60)).toBe(false);
  });
});
