import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/server/backend";
import { refreshWithSingleFlight } from "@/lib/server/refresh";
import {
  applyCookieSpecs,
  clearSessionCookieSpecs,
  COOKIE_ACCESS_TOKEN,
  COOKIE_REFRESH_TOKEN,
  isTokenExpiringSoon,
} from "@/lib/server/session";

export async function POST() {
  const cookieStore = await cookies();
  let accessToken = cookieStore.get(COOKIE_ACCESS_TOKEN)?.value;
  let refreshToken = cookieStore.get(COOKIE_REFRESH_TOKEN)?.value;

  if (refreshToken && (!accessToken || isTokenExpiringSoon(accessToken, 0))) {
    const refreshed = await refreshWithSingleFlight(refreshToken).catch(
      () => null
    );
    if (refreshed?.ok) {
      accessToken = refreshed.data.token;
      refreshToken = refreshed.data.refreshToken;
    }
  }

  if (accessToken) {
    await backendFetch("/api/auth/logout", {
      method: "POST",
      token: accessToken,
      body: JSON.stringify({ refreshToken: refreshToken ?? null }),
    }).catch(() => undefined);
  }

  const response = NextResponse.json({
    isSuccess: true,
    message: "Signed out",
    data: null,
    statusCode: 200,
  });
  applyCookieSpecs(response, clearSessionCookieSpecs());
  return response;
}
