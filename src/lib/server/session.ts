import type { NextResponse } from "next/server";
import type { AuthResponseDto, SessionUser } from "@/lib/api/types";

export const COOKIE_ACCESS_TOKEN = "mc_at";
export const COOKIE_REFRESH_TOKEN = "mc_rt";
export const COOKIE_USER = "mc_user";

export interface CookieSpec {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    sameSite: "lax";
    path: string;
    secure: boolean;
    expires?: Date;
    maxAge?: number;
  };
}

export interface CookieReader {
  get(name: string): { value: string } | undefined;
}

const isProduction = () => process.env.NODE_ENV === "production";

export function toSessionUser(auth: AuthResponseDto): SessionUser {
  return {
    userId: auth.userId,
    fullName: auth.fullName,
    role: auth.role,
    profileId: auth.profileId,
  };
}

export function buildSessionCookieSpecs(auth: AuthResponseDto): CookieSpec[] {
  const secure = isProduction();
  const atExpires = new Date(auth.tokenExpiration);
  const rtExpires = new Date(auth.refreshTokenExpiration);
  const user = toSessionUser(auth);

  return [
    {
      name: COOKIE_ACCESS_TOKEN,
      value: auth.token,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure,
        expires: Number.isNaN(atExpires.getTime()) ? undefined : atExpires,
      },
    },
    {
      name: COOKIE_REFRESH_TOKEN,
      value: auth.refreshToken,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure,
        expires: Number.isNaN(rtExpires.getTime()) ? undefined : rtExpires,
      },
    },
    {
      name: COOKIE_USER,
      value: JSON.stringify(user),
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure,
        expires: Number.isNaN(rtExpires.getTime()) ? undefined : rtExpires,
      },
    },
  ];
}

export function clearSessionCookieSpecs(): CookieSpec[] {
  const secure = isProduction();
  const clearOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure,
    maxAge: 0,
  };

  return [
    { name: COOKIE_ACCESS_TOKEN, value: "", options: clearOpts },
    { name: COOKIE_REFRESH_TOKEN, value: "", options: clearOpts },
    { name: COOKIE_USER, value: "", options: clearOpts },
  ];
}

export function readSessionFromCookies(
  cookieStore: CookieReader
): SessionUser | null {
  const rawUser = cookieStore.get(COOKIE_USER)?.value;
  if (!rawUser) return null;

  try {
    const parsed = JSON.parse(rawUser) as Partial<SessionUser>;
    if (
      typeof parsed.userId === "number" &&
      typeof parsed.fullName === "string" &&
      typeof parsed.role === "string"
    ) {
      return {
        userId: parsed.userId,
        fullName: parsed.fullName,
        role: parsed.role,
        profileId: typeof parsed.profileId === "number" ? parsed.profileId : null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function isTokenExpiringSoon(
  jwt: string | undefined,
  withinSeconds = 60
): boolean {
  if (!jwt) return true;
  const parts = jwt.split(".");
  if (parts.length !== 3) return true;

  try {
    const payloadSegment = parts[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const padded = payloadSegment.padEnd(
      payloadSegment.length + ((4 - (payloadSegment.length % 4)) % 4),
      "="
    );
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json) as { exp?: unknown };
    if (typeof payload.exp !== "number") return true;

    const nowSec = Math.floor(Date.now() / 1000);
    return payload.exp - nowSec <= withinSeconds;
  } catch {
    return true;
  }
}

export function applyCookieSpecs(
  response: NextResponse,
  specs: CookieSpec[]
): void {
  for (const spec of specs) {
    response.cookies.set(spec.name, spec.value, spec.options);
  }
}

export interface HeaderReader {
  get(name: string): string | null;
}

export function readSessionFromHeadersOrCookies(
  headerStore: HeaderReader,
  cookieStore: CookieReader
): SessionUser | null {
  const refreshedRaw = headerStore.get("x-mc-refreshed-user");
  if (refreshedRaw) {
    try {
      const parsed = JSON.parse(refreshedRaw) as Partial<SessionUser>;
      if (
        typeof parsed.userId === "number" &&
        typeof parsed.fullName === "string" &&
        typeof parsed.role === "string"
      ) {
        return {
          userId: parsed.userId,
          fullName: parsed.fullName,
          role: parsed.role,
          profileId:
            typeof parsed.profileId === "number" ? parsed.profileId : null,
        };
      }
    } catch {
      // Fall back to cookie store.
    }
  }
  return readSessionFromCookies(cookieStore);
}

export function readAccessTokenFromHeadersOrCookies(
  headerStore: HeaderReader,
  cookieStore: CookieReader
): string | undefined {
  return (
    headerStore.get("x-mc-refreshed-at") ??
    cookieStore.get(COOKIE_ACCESS_TOKEN)?.value
  );
}
