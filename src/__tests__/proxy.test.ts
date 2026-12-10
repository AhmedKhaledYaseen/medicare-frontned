import { NextRequest } from "next/server";
import { describe, expect, test } from "vitest";
import { evaluateRouteGuard, proxy } from "../proxy";

describe("evaluateRouteGuard and proxy cookie handling", () => {
  test("redirects unauthenticated /patient/appointments to login with next param", () => {
    const decision = evaluateRouteGuard("/patient/appointments?tab=upcoming", null);
    expect(decision).toEqual({
      action: "redirect",
      location: "/login?next=%2Fpatient%2Fappointments%3Ftab%3Dupcoming",
    });
  });

  test("redirects Doctor visiting /patient/records to /doctor and Patient visiting /doctor/queue to /patient", () => {
    expect(
      evaluateRouteGuard("/patient/records", {
        userId: 1,
        fullName: "Dr. Karim",
        role: "Doctor",
        profileId: 1,
      })
    ).toEqual({ action: "redirect", location: "/doctor" });

    expect(
      evaluateRouteGuard("/doctor/queue", {
        userId: 2,
        fullName: "Layla",
        role: "Patient",
        profileId: 2,
      })
    ).toEqual({ action: "redirect", location: "/patient" });
  });

  test("allows matching role and public routes", () => {
    expect(evaluateRouteGuard("/doctors", null)).toEqual({ action: "allow" });
    expect(
      evaluateRouteGuard("/doctor/queue", {
        userId: 1,
        fullName: "Dr. Karim",
        role: "Doctor",
        profileId: 1,
      })
    ).toEqual({ action: "allow" });
  });

  test("clears stale mc_user and redirects when mc_at and mc_rt are missing", async () => {
    const req = new NextRequest("http://localhost:3000/patient", {
      headers: {
        cookie: `mc_user=${encodeURIComponent(
          JSON.stringify({ userId: 2, fullName: "Layla", role: "Patient", profileId: 2 })
        )}`,
        "x-mc-refreshed-at": "spoofed-token",
      },
    });

    const res = await proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login?next=%2Fpatient");
    const setCookies = res.headers.getSetCookie?.() ?? [];
    expect(setCookies.some((c) => c.startsWith("mc_user=;"))).toBe(true);
  });
});
