import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ConsultationWorkspace } from "@/features/consultation/components/consultation-workspace";
import { DoctorAppointmentsTable } from "../components/doctor-appointments-table";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("Consultation workflow guard on Confirmed appointments", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("DoctorAppointmentsTable only links Consultation for InProgress appointments", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: [
            {
              id: 1,
              patientId: 10,
              patientName: "Waiting Patient",
              familyMemberId: null,
              familyMemberName: null,
              offlinePatientPhone: null,
              doctorId: 1,
              doctorName: "Dr. Karim",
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
              clinicName: null,
              clinicAddress: null,
              currentServingNumber: null,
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
            },
            {
              id: 2,
              patientId: 11,
              patientName: "Active Patient",
              familyMemberId: null,
              familyMemberName: null,
              offlinePatientPhone: null,
              doctorId: 1,
              doctorName: "Dr. Karim",
              specialization: "Cardiology",
              appointmentDate: "2026-12-10T00:00:00",
              startTime: "10:20:00",
              endTime: "10:40:00",
              status: "InProgress",
              statusText: "",
              queueNumber: 2,
              queueStatus: "InConsultation",
              refundStatus: "None",
              refundStatusText: "",
              notes: null,
              cancellationReason: null,
              doctorProfileImageUrl: null,
              patientProfileImageUrl: null,
              clinicId: 1,
              clinicName: null,
              clinicAddress: null,
              currentServingNumber: 2,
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
            },
          ],
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    renderWithQuery(<DoctorAppointmentsTable />);

    expect(await screen.findByText("Waiting Patient")).toBeInTheDocument();
    const consultLinks = screen.getAllByRole("link", { name: /consultation/i });
    expect(consultLinks).toHaveLength(1);
    expect(consultLinks[0]).toHaveAttribute("href", "/doctor/consultation/2");
  });

  test("ConsultationWorkspace shows start-from-queue notice when appointment is not InProgress", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: {
            appointment: {
              id: 1,
              patientId: 10,
              patientName: "Waiting Patient",
              familyMemberId: null,
              familyMemberName: null,
              offlinePatientPhone: null,
              doctorId: 1,
              doctorName: "Dr. Karim",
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
              clinicName: null,
              clinicAddress: null,
              currentServingNumber: null,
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
            },
            patient: {
              patientId: 10,
              familyMemberId: null,
              fullName: "Waiting Patient",
              profileImageUrl: null,
              age: 29,
              gender: "Female",
              bloodType: "O+",
              chronicConditions: [],
              allergies: [],
              isFamilyMember: false,
            },
            medicalHistory: [],
            previousVisits: [],
            previousDiagnoses: [],
            previousPrescriptions: [],
          },
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    renderWithQuery(<ConsultationWorkspace appointmentId={1} />);

    expect(
      await screen.findByText(/must be called in from the live queue/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /complete consultation/i })
    ).not.toBeInTheDocument();
  });
});
