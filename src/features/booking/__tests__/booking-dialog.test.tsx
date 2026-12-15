import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { doctorKeys } from "@/features/doctors/api";
import { BookingDialog } from "../components/booking-dialog";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}));

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function renderWithClient(ui: ReactNode, client: QueryClient) {
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("BookingDialog", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    pushMock.mockReset();
    vi.restoreAllMocks();
  });

  test("submits booking for selected family member and redirects to appointment detail", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/patient/family-members")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              {
                id: 9,
                patientId: 4,
                name: "Youssef Ahmed",
                relation: "Child",
                age: 7,
                gender: "Male",
                bloodType: null,
                medicalHistory: null,
                allergies: null,
                chronicDiseases: null,
              },
            ],
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/appointment") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Booked",
            data: { id: 77 },
            statusCode: 201,
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: null }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = makeClient();
    const user = userEvent.setup();

    renderWithClient(
      <BookingDialog
        doctorId={1}
        doctorName="Dr. Karim Mansour"
        consultationFee={350}
        selectedDate="2026-12-10"
        selectedSlot="10:00:00"
      />,
      client
    );

    await user.click(screen.getByRole("button", { name: /book appointment/i }));
    const select = await screen.findByLabelText(/booking for/i);
    await user.selectOptions(select, "9");
    await user.type(screen.getByLabelText(/notes/i), "Fever check");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/appointment",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            doctorId: 1,
            appointmentDate: "2026-12-10",
            startTime: "10:00:00",
            notes: "Fever check",
            familyMemberId: 9,
          }),
        })
      );
      expect(pushMock).toHaveBeenCalledWith("/patient/appointments/77");
    });
  });

  test("on 409 Conflict shows error message, preserves notes, and invalidates available-slots query", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/patient/family-members")) {
        return new Response(
          JSON.stringify({ isSuccess: true, message: "ok", data: [], statusCode: 200 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/appointment") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            isSuccess: false,
            message: "Sorry, this slot is already booked! Please choose another time",
            statusCode: 409,
          }),
          { status: 409, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: null }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = makeClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const user = userEvent.setup();

    const onConflict = vi.fn();
    renderWithClient(
      <BookingDialog
        doctorId={1}
        doctorName="Dr. Karim Mansour"
        consultationFee={350}
        selectedDate="2026-12-10"
        selectedSlot="10:00:00"
        onConflict={onConflict}
      />,
      client
    );

    await user.click(screen.getByRole("button", { name: /book appointment/i }));
    const notesInput = await screen.findByLabelText(/notes/i);
    await user.type(notesInput, "Keep my notes");
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(
      await screen.findByText(/already booked/i)
    ).toBeInTheDocument();
    expect(notesInput).toHaveValue("Keep my notes");
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: doctorKeys.availableSlots(1, "2026-12-10"),
    });
    expect(onConflict).toHaveBeenCalledTimes(1);
  });
});
