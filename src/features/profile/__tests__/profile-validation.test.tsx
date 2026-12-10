import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DoctorProfileForm } from "../components/doctor-profile-form";
import { PatientProfileForm } from "../components/patient-profile-form";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("Profile forms validation and field clearing", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("DoctorProfileForm shows visible validation errors and includes boardCertification input", async () => {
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
              bio: "Bio",
              consultationFee: 350,
              averageRating: 4.8,
              totalReviews: 10,
              isAvailable: true,
              languages: ["English"],
              associatedClinics: [],
              qrCodeKey: "DOC-1-XYZ",
              boardCertification: "Egyptian Board",
              totalPatients: 20,
            },
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/doctor/qr-code")) {
        return new Response(
          JSON.stringify({ isSuccess: true, message: "ok", data: "DOC-1-XYZ", statusCode: 200 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: null }), { status: 200 });
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<DoctorProfileForm />);

    const boardInput = await screen.findByLabelText(/board certification/i);
    expect(boardInput).toHaveValue("Egyptian Board");

    const feeInput = screen.getByLabelText(/consultation fee/i);
    await user.clear(feeInput);
    await user.click(screen.getByRole("button", { name: /save profile/i }));

    expect(
      await screen.findByText(/consultation fee is required/i)
    ).toBeInTheDocument();
  });

  test("PatientProfileForm renders field validation errors and sends empty string when clearing optional fields", async () => {
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      if (init?.method === "PUT") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Updated",
            data: {
              id: 4,
              userId: 8,
              fullName: "Layla Ahmed",
              phoneNumber: "01090000020",
              email: "layla@demo.local",
              gender: "Female",
              age: 31,
              address: "",
              bloodType: "O+",
              allergies: "",
              chronicDiseases: "",
            },
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: {
            id: 4,
            userId: 8,
            fullName: "Layla Ahmed",
            phoneNumber: "01090000020",
            email: "layla@demo.local",
            gender: "Female",
            age: 31,
            address: "Cairo",
            bloodType: "O+",
            allergies: "Penicillin",
            chronicDiseases: "Asthma",
          },
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<PatientProfileForm />);

    const emailInput = await screen.findByLabelText(/^email$/i);
    await user.clear(emailInput);
    await user.type(emailInput, "not-an-email");
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText(/invalid email/i)).toBeInTheDocument();

    await user.clear(emailInput);
    await user.type(emailInput, "layla@demo.local");
    await user.clear(screen.getByLabelText(/allergies/i));
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/patient/profile",
        expect.objectContaining({
          method: "PUT",
          body: expect.stringContaining('"allergies":""'),
        })
      );
    });
  });
});
