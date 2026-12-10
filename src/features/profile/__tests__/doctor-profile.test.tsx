import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DoctorProfileForm } from "../components/doctor-profile-form";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("DoctorProfileForm", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("renders QR code SVG from raw string ApiResponse<string> returned by /api/bff/doctor/qr-code", async () => {
    globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.endsWith("/api/bff/doctor/profile")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: {
              id: 1,
              userId: 3,
              fullName: "Dr. Karim Mansour",
              phoneNumber: "01090000010",
              email: "karim@demo.local",
              profileImageUrl: null,
              specialization: "Cardiology",
              yearsOfExperience: 12,
              bio: "Cardiologist",
              consultationFee: 350,
              averageRating: 4.8,
              totalReviews: 12,
              isAvailable: true,
              languages: ["English", "Arabic"],
              associatedClinics: ["Medicare Demo Clinic"],
              qrCodeKey: "DOC-1-ABCD1234",
              totalPatients: 40,
            },
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/doctor/qr-code")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "QR code key retrieved successfully",
            data: "DOC-1-ABCD1234",
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: null }), {
        status: 200,
      });
    }) as unknown as typeof fetch;

    renderWithQuery(<DoctorProfileForm />);

    expect(await screen.findByText("DOC-1-ABCD1234")).toBeInTheDocument();
    expect(screen.getByTestId("doctor-qr-svg")).toBeInTheDocument();
  });
});
