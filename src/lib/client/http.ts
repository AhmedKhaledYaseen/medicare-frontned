import { ApiError } from "@/lib/api/errors";
import type { ApiResponse, PaginationMeta } from "@/lib/api/types";

function buildBffUrl(path: string): string {
  if (path.startsWith("/api/")) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `/api/bff${normalized}`;
}

function redirectToLoginOn401() {
  if (typeof window !== "undefined") {
    const next = `${window.location.pathname}${window.location.search}`;
    if (!window.location.pathname.startsWith("/login")) {
      const loginUrl = new URL("/login", window.location.origin);
      loginUrl.searchParams.set("next", next);
      window.location.assign(loginUrl.toString());
    }
  }
}

async function performRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ data: T; headers: Headers }> {
  const headers = new Headers(init.headers);
  headers.set("x-mc-bff", "1");
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (
    init.body &&
    typeof init.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(buildBffUrl(path), {
    ...init,
    headers,
    credentials: "same-origin",
  });

  if (response.status === 429) {
    throw new ApiError(429, "Too many attempts, wait a minute");
  }

  const json = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  const effectiveStatus = json?.statusCode ?? response.status;

  if (effectiveStatus === 401 || response.status === 401) {
    if (!path.startsWith("/api/session/")) {
      redirectToLoginOn401();
    }
    throw new ApiError(
      401,
      json?.message ?? "Please sign in to continue.",
      json?.errors ?? []
    );
  }

  if (!response.ok || !json || !json.isSuccess) {
    throw new ApiError(
      effectiveStatus,
      json?.message ?? `Request failed (${response.status})`,
      json?.errors ?? []
    );
  }

  return { data: json.data as T, headers: response.headers };
}

export async function bffFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const { data } = await performRequest<T>(path, init);
  return data;
}

export async function bffFetchPaginated<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ items: T; pagination: PaginationMeta }> {
  const { data, headers } = await performRequest<T>(path, init);

  const parseHeader = (name: string, fallback: number): number => {
    const raw = headers.get(name);
    if (!raw) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
  };

  return {
    items: data,
    pagination: {
      totalCount: parseHeader("x-total-count", Array.isArray(data) ? data.length : 0),
      page: parseHeader("x-page", 1),
      pageSize: parseHeader("x-page-size", 50),
      totalPages: parseHeader("x-total-pages", 1),
    },
  };
}
