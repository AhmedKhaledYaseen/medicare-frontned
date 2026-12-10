import { NextResponse } from "next/server";
import type { AuthResponseDto } from "@/lib/api/types";
import { backendFetch } from "@/lib/server/backend";
import { getServerEnv } from "@/lib/server/env";
import {
  applyCookieSpecs,
  buildSessionCookieSpecs,
  toSessionUser,
} from "@/lib/server/session";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    role?: string;
  } | null;

  if (body?.role !== "Patient" && body?.role !== "Doctor") {
    return NextResponse.json(
      {
        isSuccess: false,
        message: "Demo role must be Patient or Doctor",
        data: null,
        statusCode: 400,
      },
      { status: 400 }
    );
  }

  const env = getServerEnv();
  const phone =
    body.role === "Patient" ? env.demoPatientPhone : env.demoDoctorPhone;

  if (!phone || !env.demoPassword) {
    return NextResponse.json(
      {
        isSuccess: false,
        message:
          "Demo credentials are not configured. Set DEMO_PATIENT_PHONE, DEMO_DOCTOR_PHONE, and DEMO_PASSWORD in .env.local.",
        data: null,
        statusCode: 503,
      },
      { status: 503 }
    );
  }

  const res = await backendFetch<AuthResponseDto>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ phone, password: env.demoPassword }),
  });

  if (!res.ok || !res.body?.isSuccess || !res.body.data) {
    return NextResponse.json(
      res.body ?? {
        isSuccess: false,
        message: "Demo login failed",
        data: null,
        statusCode: res.status,
      },
      { status: res.status }
    );
  }

  const auth = res.body.data;
  const response = NextResponse.json({
    isSuccess: true,
    message: res.body.message,
    data: { user: toSessionUser(auth) },
    statusCode: 200,
  });
  applyCookieSpecs(response, buildSessionCookieSpecs(auth));
  return response;
}
