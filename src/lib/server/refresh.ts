import type { AuthResponseDto } from "@/lib/api/types";
import { backendFetch } from "./backend";

export type RefreshResult =
  | { ok: true; data: AuthResponseDto }
  | { ok: false; invalidToken: boolean };

const inflight = new Map<string, Promise<RefreshResult>>();

/**
 * Coordinates /api/auth/refresh-token across concurrent server requests
 * sharing the same refresh token so strict backend rotation does not race.
 */
export async function refreshWithSingleFlight(
  refreshToken: string
): Promise<RefreshResult> {
  if (!refreshToken) {
    return { ok: false, invalidToken: true };
  }

  const existing = inflight.get(refreshToken);
  if (existing) return existing;

  const task = (async (): Promise<RefreshResult> => {
    try {
      const res = await backendFetch<AuthResponseDto>(
        "/api/auth/refresh-token",
        {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
        }
      );

      if (res.ok && res.body?.isSuccess && res.body.data) {
        return { ok: true, data: res.body.data };
      }

      return {
        ok: false,
        invalidToken: res.status === 401 || res.status === 403,
      };
    } catch {
      return { ok: false, invalidToken: false };
    } finally {
      inflight.delete(refreshToken);
    }
  })();

  inflight.set(refreshToken, task);
  return task;
}
