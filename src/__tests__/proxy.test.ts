import { describe, expect, test } from "vitest";
import { evaluateRouteGuard } from "../proxy";

describe("evaluateRouteGuard", () => {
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
});
