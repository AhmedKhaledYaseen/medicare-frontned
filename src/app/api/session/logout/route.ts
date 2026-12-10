import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/server/backend";
import {
  applyCookieSpecs,
  clearSessionCookieSpecs,
  COOKIE_ACCESS_TOKEN,
  COOKIE_REFRESH_TOKEN,
} from "@/lib/server/session";

export async function POST() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(COOKIE_ACCESS_TOKEN)?.value;
  const refreshToken = cookieStore.get(COOKIE_REFRESH_TOKEN)?.value;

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
