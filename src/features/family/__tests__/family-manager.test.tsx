import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { FamilyManager } from "../components/family-manager";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("FamilyManager", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("renders existing family members, adds a new member, and deletes a member", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/patient/family-members") && (!init?.method || init.method === "GET")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              {
                id: 5,
                patientId: 4,
                name: "Youssef Ahmed",
                relation: "Child",
                age: 7,
                gender: "Male",
                bloodType: "O+",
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
      if (u.endsWith("/api/bff/patient/family-members") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Added",
            data: {
              id: 6,
              patientId: 4,
              name: "Salma Ahmed",
              relation: "Parent",
              age: 62,
              gender: "Female",
              bloodType: null,
              medicalHistory: null,
              allergies: null,
              chronicDiseases: null,
            },
            statusCode: 201,
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/patient/family-members/5") && init?.method === "DELETE") {
        return new Response(
          JSON.stringify({ isSuccess: true, message: "Removed", data: null, statusCode: 200 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: [] }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<FamilyManager />);

    expect(await screen.findByText("Youssef Ahmed")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^name$/i), "Salma Ahmed");
    await user.selectOptions(screen.getByLabelText(/relation/i), "Parent");
    const ageInput = screen.getByLabelText(/^age$/i);
    await user.clear(ageInput);
    await user.type(ageInput, "62");
    await user.selectOptions(screen.getByLabelText(/gender/i), "Female");
    await user.click(screen.getByRole("button", { name: /add family member/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/patient/family-members",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"name":"Salma Ahmed"'),
        })
      );
    });

    await user.click(screen.getByRole("button", { name: /remove youssef ahmed/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/patient/family-members/5",
        expect.objectContaining({ method: "DELETE" })
      );
    });
  });
});
