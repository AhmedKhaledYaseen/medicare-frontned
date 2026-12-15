import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { AppointmentDto } from "@/lib/api/types";
import { LiveQueueBoard } from "../components/live-queue-board";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function makeAppt(overrides: Partial<AppointmentDto>): AppointmentDto {
  return {
    id: 1,
    patientId: 10,
    patientName: "Patient One",
    familyMemberId: null,
    familyMemberName: null,
    offlinePatientPhone: null,
    doctorId: 1,
    doctorName: "Dr. Karim Mansour",
    specialization: "Cardiology",
    appointmentDate: "2026-12-10T00:00:00",
    startTime: "10:00:00",
    endTime: "10:20:00",
    status: "Confirmed",
    statusText: "",
    queueNumber: 1,
    queueStatus: "Waiting",
    refundStatus: "None",
    refundStatusText: "",
    notes: null,
    cancellationReason: null,
    doctorProfileImageUrl: null,
    patientProfileImageUrl: null,
    clinicId: 1,
    clinicName: "Medicare Demo Clinic",
    clinicAddress: null,
    currentServingNumber: 1,
    isEmergency: false,
    chiefComplaint: null,
    isPaid: false,
    paymentStatus: "Pending",
    paymentStatusText: "",
    consultationFee: 350,
    paymentMethod: "Cash",
    paymentMethodText: "",
    offlinePatientAge: null,
    offlinePatientGender: null,
    createdAt: "2026-12-10T08:00:00Z",
    ...overrides,
  };
}

describe("LiveQueueBoard", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("prompts confirmation before calling next when a patient is currently InConsultation", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/doctor/live-queue")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              makeAppt({
                id: 101,
                patientName: "Active Patient",
                status: "InProgress",
                queueStatus: "InConsultation",
                queueNumber: 1,
              }),
              makeAppt({
                id: 102,
                patientName: "Waiting Patient",
                status: "Confirmed",
                queueStatus: "Waiting",
                queueNumber: 2,
              }),
            ],
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/appointment/queue/call-next") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Called",
            data: makeAppt({
              id: 102,
              patientName: "Waiting Patient",
              status: "InProgress",
              queueStatus: "InConsultation",
              queueNumber: 2,
            }),
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: [] }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<LiveQueueBoard />);

    expect(await screen.findByText("Active Patient")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /call next patient/i }));

    expect(
      await screen.findByText(/complete the active consultation/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      "/api/bff/appointment/queue/call-next",
      expect.anything()
    );

    await user.click(screen.getByRole("button", { name: /confirm & call next/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/appointment/queue/call-next",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  test("calls Call Next immediately when no patient is InConsultation", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/doctor/live-queue")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              makeAppt({
                id: 102,
                patientName: "Waiting Patient",
                status: "Confirmed",
                queueStatus: "Waiting",
                queueNumber: 1,
              }),
            ],
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/appointment/queue/call-next") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Called",
            data: makeAppt({
              id: 102,
              patientName: "Waiting Patient",
              status: "InProgress",
              queueStatus: "InConsultation",
              queueNumber: 1,
            }),
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: [] }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<LiveQueueBoard />);

    expect(await screen.findByText("Waiting Patient")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /call next patient/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/appointment/queue/call-next",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  test("allows marking a Waiting appointment NoShow or Cancelled via status endpoint", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/doctor/live-queue")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              makeAppt({
                id: 205,
                patientName: "Layla Ahmed",
                status: "Confirmed",
                queueStatus: "Waiting",
                queueNumber: 1,
              }),
            ],
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/appointment/205/status") && init?.method === "PUT") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Updated",
            data: makeAppt({ id: 205, status: "NoShow", queueStatus: null }),
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: [] }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<LiveQueueBoard />);

    expect(await screen.findByText("Layla Ahmed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /no show/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/appointment/205/status",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ status: "NoShow" }),
        })
      );
    });

    await user.click(screen.getByRole("button", { name: /^cancel$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/appointment/205/status",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ status: "Cancelled" }),
        })
      );
    });
  });

  test("disables Confirm & Call Next button while callNext mutation is pending", async () => {
    let resolveCallNext!: (res: Response) => void;
    const callNextPromise = new Promise<Response>((resolve) => {
      resolveCallNext = resolve;
    });

    globalThis.fetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/doctor/live-queue")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              makeAppt({
                id: 301,
                patientName: "In Progress",
                status: "InProgress",
                queueStatus: "InConsultation",
                queueNumber: 1,
              }),
              makeAppt({
                id: 302,
                patientName: "Waiting Next",
                status: "Confirmed",
                queueStatus: "Waiting",
                queueNumber: 2,
              }),
            ],
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/appointment/queue/call-next") && init?.method === "POST") {
        return callNextPromise;
      }
      return new Response(JSON.stringify({ isSuccess: true, data: [] }), { status: 200 });
    }) as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<LiveQueueBoard />);

    expect(await screen.findByText("In Progress")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /call next patient/i }));
    const confirmBtn = await screen.findByRole("button", { name: /confirm & call next/i });
    await user.click(confirmBtn);

    expect(confirmBtn).toBeDisabled();

    resolveCallNext(
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "Called",
          data: makeAppt({ id: 302, status: "InProgress", queueStatus: "InConsultation" }),
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
  });
});
