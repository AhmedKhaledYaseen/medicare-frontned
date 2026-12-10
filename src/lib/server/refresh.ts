import type { AuthResponseDto } from "@/lib/api/types";
import { backendFetch } from "./backend";

const inflight = new Map<string, Promise<AuthResponseDto | null>>();

/**
 * Coordinates /api/auth/refresh-token across concurrent server requests
 * sharing the same refresh token so strict backend rotation does not race.
 */
export async function refreshWithSingleFlight(
  refreshToken: string
): Promise<AuthResponseDto | null> {
  if (!refreshToken) return null;

  const existing = inflight.get(refreshToken);
  if (existing) return existing;

  const task = (async (): Promise<AuthResponseDto | null> => {
    try {
      const res = await backendFetch<AuthResponseDto>(
        "/api/auth/refresh-token",
        {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
        }
      );

      if (!res.ok || !res.body?.isSuccess || !res.body.data) {
        return null;
      }

      return res.body.data;
    } catch {
      return null;
    } finally {
      inflight.delete(refreshToken);
    }
  })();

  inflight.set(refreshToken, task);
  return task;
}
