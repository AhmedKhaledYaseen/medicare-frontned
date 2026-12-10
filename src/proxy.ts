import { NextRequest, NextResponse } from "next/server";
import type { SessionUser } from "@/lib/api/types";
import { refreshWithSingleFlight } from "@/lib/server/refresh";
import {
  applyCookieSpecs,
  buildSessionCookieSpecs,
  clearSessionCookieSpecs,
  COOKIE_ACCESS_TOKEN,
  COOKIE_REFRESH_TOKEN,
  isTokenExpiringSoon,
  readSessionFromCookies,
  toSessionUser,
} from "@/lib/server/session";

export type RouteGuardDecision =
  | { action: "allow" }
  | { action: "redirect"; location: string };

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function evaluateRouteGuard(
  pathnameWithQuery: string,
  user: SessionUser | null
): RouteGuardDecision {
  const pathname = pathnameWithQuery.split("?")[0];

  if (matchesPrefix(pathname, "/patient")) {
    if (!user) {
      return {
        action: "redirect",
        location: `/login?next=${encodeURIComponent(pathnameWithQuery)}`,
      };
    }
    if (user.role !== "Patient") {
      return {
        action: "redirect",
        location: user.role === "Doctor" ? "/doctor" : "/",
      };
    }
  }

  if (matchesPrefix(pathname, "/doctor")) {
    if (!user) {
      return {
        action: "redirect",
        location: `/login?next=${encodeURIComponent(pathnameWithQuery)}`,
      };
    }
    if (user.role !== "Doctor") {
      return {
        action: "redirect",
        location: user.role === "Patient" ? "/patient" : "/",
      };
    }
  }

  return { action: "allow" };
}

export async function proxy(request: NextRequest) {
  const accessToken = request.cookies.get(COOKIE_ACCESS_TOKEN)?.value;
  const refreshToken = request.cookies.get(COOKIE_REFRESH_TOKEN)?.value;
  let user = readSessionFromCookies(request.cookies);

  let refreshedCookies: ReturnType<typeof buildSessionCookieSpecs> | null = null;
  let clearedCookies: ReturnType<typeof clearSessionCookieSpecs> | null = null;
  const forwardedHeaders = new Headers(request.headers);

  if (refreshToken && (!accessToken || isTokenExpiringSoon(accessToken, 60))) {
    const refreshed = await refreshWithSingleFlight(refreshToken);
    if (refreshed) {
      user = toSessionUser(refreshed);
      refreshedCookies = buildSessionCookieSpecs(refreshed);
      forwardedHeaders.set("x-mc-refreshed-at", refreshed.token);
    } else {
      user = null;
      clearedCookies = clearSessionCookieSpecs();
    }
  }

  const pathnameWithQuery = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const decision = evaluateRouteGuard(pathnameWithQuery, user);

  if (decision.action === "redirect") {
    const redirectRes = NextResponse.redirect(
      new URL(decision.location, request.url)
    );
    if (refreshedCookies) applyCookieSpecs(redirectRes, refreshedCookies);
    if (clearedCookies) applyCookieSpecs(redirectRes, clearedCookies);
    return redirectRes;
  }

  const nextRes = NextResponse.next({
    request: { headers: forwardedHeaders },
  });
  if (refreshedCookies) applyCookieSpecs(nextRes, refreshedCookies);
  if (clearedCookies) applyCookieSpecs(nextRes, clearedCookies);
  return nextRes;
}

export const config = {
  matcher: ["/patient/:path*", "/doctor/:path*", "/api/bff/:path*"],
};
