import { NextResponse } from "next/server";
import type { AuthResponseDto, LoginDto } from "@/lib/api/types";
import { backendFetch } from "@/lib/server/backend";
import {
  applyCookieSpecs,
  buildSessionCookieSpecs,
  toSessionUser,
} from "@/lib/server/session";

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as LoginDto | null;
  if (!payload?.phone || !payload?.password) {
    return NextResponse.json(
      {
        isSuccess: false,
        message: "Phone number and password are required",
        data: null,
        statusCode: 400,
      },
      { status: 400 }
    );
  }

  const res = await backendFetch<AuthResponseDto>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!res.ok || !res.body?.isSuccess || !res.body.data) {
    return NextResponse.json(
      res.body ?? {
        isSuccess: false,
        message: "Sign in failed",
        data: null,
        statusCode: res.status,
      },
      { status: res.status }
    );
  }

  const auth = res.body.data;
  if (auth.pendingApproval || !auth.token) {
    return NextResponse.json(
      {
        isSuccess: false,
        message: "Your account is waiting for administrator approval",
        data: null,
        statusCode: 403,
      },
      { status: 403 }
    );
  }

  const response = NextResponse.json({
    isSuccess: true,
    message: res.body.message,
    data: { user: toSessionUser(auth) },
    statusCode: 200,
  });
  applyCookieSpecs(response, buildSessionCookieSpecs(auth));
  return response;
}
