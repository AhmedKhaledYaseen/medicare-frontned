import { afterEach, describe, expect, test, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { bffFetch, bffFetchPaginated } from "../http";

describe("client http bffFetch", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("unwraps upload response when backend omits statusCode in JSON body", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "Image uploaded successfully",
          data: { url: "http://localhost:5002/uploads/profiles/a.png" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const form = new FormData();
    const res = await bffFetch<{ url: string }>("/upload/profile-image", {
      method: "POST",
      body: form,
    });

    expect(res.url).toBe("http://localhost:5002/uploads/profiles/a.png");
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get("x-mc-bff")).toBe("1");
  });

  test("throws ApiError with friendly rate-limit message on 429", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({ isSuccess: false, message: "Too many requests", statusCode: 429 }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    await expect(bffFetch("/doctor")).rejects.toMatchObject({
      status: 429,
      message: "Too many attempts, wait a minute",
    });
  });

  test("extracts validation errors array on 400", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: false,
          message: "Validation failed",
          errors: ["Diagnosis is required"],
          statusCode: 400,
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    try {
      await bffFetch("/doctor/consultation/1/complete", { method: "POST", body: "{}" });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(400);
      expect((err as ApiError).errors).toEqual(["Diagnosis is required"]);
    }
  });

  test("bffFetchPaginated parses X-Total-* pagination headers", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({ isSuccess: true, message: "ok", data: [{ id: 1 }], statusCode: 200 }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "X-Total-Count": "25",
            "X-Page": "2",
            "X-Page-Size": "10",
            "X-Total-Pages": "3",
          },
        }
      )
    ) as unknown as typeof fetch;

    const result = await bffFetchPaginated<Array<{ id: number }>>("/doctor?page=2&pageSize=10");
    expect(result.items).toEqual([{ id: 1 }]);
    expect(result.pagination).toEqual({
      totalCount: 25,
      page: 2,
      pageSize: 10,
      totalPages: 3,
    });
  });

  test("does not trigger window.location redirect on 401 from /api/session/ routes", async () => {
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      value: { pathname: "/register", search: "", origin: "http://localhost:3000", assign: assignMock },
      writable: true,
    });

    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({ isSuccess: false, message: "Invalid credentials", statusCode: 401 }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    await expect(
      bffFetch("/api/session/login", { method: "POST", body: "{}" })
    ).rejects.toMatchObject({ status: 401 });
    expect(assignMock).not.toHaveBeenCalled();
  });
});
