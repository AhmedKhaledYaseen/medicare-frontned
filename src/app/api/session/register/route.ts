import { NextResponse } from "next/server";
import type { AuthResponseDto, RegisterPatientDto } from "@/lib/api/types";
import { backendFetch } from "@/lib/server/backend";
import {
  applyCookieSpecs,
  buildSessionCookieSpecs,
  toSessionUser,
} from "@/lib/server/session";

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as
    | RegisterPatientDto
    | null;
  if (!payload) {
    return NextResponse.json(
      {
        isSuccess: false,
        message: "Invalid registration payload",
        data: null,
        statusCode: 400,
      },
      { status: 400 }
    );
  }

  const res = await backendFetch<AuthResponseDto>("/api/auth/register/patient", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!res.ok || !res.body?.isSuccess || !res.body.data) {
    return NextResponse.json(
      res.body ?? {
        isSuccess: false,
        message: "Registration failed",
        data: null,
        statusCode: res.status,
      },
      { status: res.status }
    );
  }

  const auth = res.body.data;
  const response = NextResponse.json(
    {
      isSuccess: true,
      message: res.body.message,
      data: { user: toSessionUser(auth) },
      statusCode: 201,
    },
    { status: 201 }
  );
  applyCookieSpecs(response, buildSessionCookieSpecs(auth));
  return response;
}
