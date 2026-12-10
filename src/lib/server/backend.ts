import type { ApiResponse } from "@/lib/api/types";
import { getServerEnv } from "./env";

export interface BackendFetchResult<T> {
  ok: boolean;
  status: number;
  body: ApiResponse<T> | null;
  headers: Headers;
}

export async function backendFetch<T>(
  path: string,
  init: RequestInit & { token?: string } = {}
): Promise<BackendFetchResult<T>> {
  const { apiBaseUrl } = getServerEnv();
  const { token, headers: initHeaders, ...rest } = init;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${apiBaseUrl}${normalizedPath}`;

  const headers = new Headers(initHeaders);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (
    rest.body &&
    typeof rest.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(url, {
      ...rest,
      headers,
      cache: rest.cache ?? "no-store",
    });

    const contentType = response.headers.get("content-type") ?? "";
    let body: ApiResponse<T> | null = null;
    if (contentType.includes("application/json")) {
      body = (await response.json().catch(() => null)) as ApiResponse<T> | null;
    }

    return {
      ok: response.ok && (body ? body.isSuccess !== false : true),
      status: response.status,
      body,
      headers: response.headers,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      body: {
        isSuccess: false,
        message: "Medical backend service is unreachable.",
        data: null,
        statusCode: 503,
      },
      headers: new Headers(),
    };
  }
}
