import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/server/env";
import { refreshWithSingleFlight } from "@/lib/server/refresh";
import {
  applyCookieSpecs,
  buildSessionCookieSpecs,
  clearSessionCookieSpecs,
  COOKIE_ACCESS_TOKEN,
  COOKIE_REFRESH_TOKEN,
  type CookieSpec,
} from "@/lib/server/session";

const PAGINATION_HEADERS = [
  "x-total-count",
  "x-page",
  "x-page-size",
  "x-total-pages",
];

type RouteContext = { params: Promise<{ path: string[] }> };

async function forwardToBackend(
  request: NextRequest,
  targetUrl: string,
  accessToken: string | undefined,
  bodyBuffer: ArrayBuffer | undefined
): Promise<Response> {
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("content-type", contentType);
  }
  const accept = request.headers.get("accept");
  headers.set("accept", accept ?? "application/json");
  if (accessToken) {
    headers.set("authorization", `Bearer ${accessToken}`);
  }

  return fetch(targetUrl, {
    method: request.method,
    headers,
    body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
    cache: "no-store",
  });
}

function buildProxyResponse(
  backendRes: Response,
  rawBody: ArrayBuffer,
  cookieSpecs?: CookieSpec[]
): NextResponse {
  const headers = new Headers();
  const contentType = backendRes.headers.get("content-type");
  if (contentType) {
    headers.set("content-type", contentType);
  }
  for (const name of PAGINATION_HEADERS) {
    const val = backendRes.headers.get(name);
    if (val !== null) {
      headers.set(name, val);
    }
  }

  const response = new NextResponse(rawBody, {
    status: backendRes.status,
    headers,
  });

  if (cookieSpecs) {
    applyCookieSpecs(response, cookieSpecs);
  }

  return response;
}

async function handleBff(request: NextRequest, context: RouteContext) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    if (request.headers.get("x-mc-bff") !== "1") {
      return NextResponse.json(
        {
          isSuccess: false,
          message: "Missing required BFF header",
          data: null,
          statusCode: 403,
        },
        { status: 403 }
      );
    }
  }

  const { path } = await context.params;
  if (
    path.length === 0 ||
    path.some(
      (seg) =>
        seg === "." ||
        seg === ".." ||
        seg.trim() === "" ||
        /[/\\?#]/.test(seg)
    )
  ) {
    return NextResponse.json(
      {
        isSuccess: false,
        message: "Invalid API path",
        data: null,
        statusCode: 400,
      },
      { status: 400 }
    );
  }
  const { apiBaseUrl } = getServerEnv();
  const safePath = path.map((seg) => encodeURIComponent(seg)).join("/");
  const targetUrl = `${apiBaseUrl}/api/${safePath}${request.nextUrl.search}`;

  const cookieStore = await cookies();
  const accessToken =
    request.headers.get("x-mc-refreshed-at") ??
    cookieStore.get(COOKIE_ACCESS_TOKEN)?.value;
  const refreshToken = cookieStore.get(COOKIE_REFRESH_TOKEN)?.value;

  const bodyBuffer =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  try {
    let backendRes = await forwardToBackend(
      request,
      targetUrl,
      accessToken,
      bodyBuffer
    );
    let cookieSpecs: CookieSpec[] | undefined;

    if (backendRes.status === 401 && refreshToken) {
      const refreshRes = await refreshWithSingleFlight(refreshToken);
      if (refreshRes.ok) {
        cookieSpecs = buildSessionCookieSpecs(refreshRes.data);
        backendRes = await forwardToBackend(
          request,
          targetUrl,
          refreshRes.data.token,
          bodyBuffer
        );
      } else if (refreshRes.invalidToken) {
        cookieSpecs = clearSessionCookieSpecs();
      }
    }

    const rawBody = await backendRes.arrayBuffer();
    return buildProxyResponse(backendRes, rawBody, cookieSpecs);
  } catch {
    return NextResponse.json(
      {
        isSuccess: false,
        message: "Medical backend service is unreachable.",
        data: null,
        statusCode: 503,
      },
      { status: 503 }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handleBff(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handleBff(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handleBff(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handleBff(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handleBff(request, context);
}
