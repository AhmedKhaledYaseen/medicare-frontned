import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { MedicationsEditor } from "../components/medications-editor";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: vi.fn() }),
}));

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("MedicationsEditor", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    pushMock.mockReset();
    vi.restoreAllMocks();
  });

  test("adds and removes medication rows and enforces diagnosis/instructions limits", async () => {
    const user = userEvent.setup();
    renderWithQuery(<MedicationsEditor appointmentId={44} />);

    await user.click(screen.getByRole("button", { name: /add medication/i }));
    await user.click(screen.getByRole("button", { name: /add medication/i }));
    expect(screen.getAllByLabelText(/medication name/i)).toHaveLength(2);

    const removeButtons = screen.getAllByRole("button", {
      name: /remove medication/i,
    });
    await user.click(removeButtons[0]);
    expect(screen.getAllByLabelText(/medication name/i)).toHaveLength(1);

    const diagInput = screen.getByLabelText(/diagnosis/i);
    fireEvent.change(diagInput, { target: { value: "a".repeat(501) } });
    await user.click(
      screen.getByRole("button", { name: /complete consultation/i })
    );

    expect(
      await screen.findByText(/500 characters or less/i)
    ).toBeInTheDocument();
  });

  test("submits CompleteConsultationDto and navigates back to /doctor/queue", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "Completed",
          data: { id: 88 },
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<MedicationsEditor appointmentId={44} />);

    await user.type(screen.getByLabelText(/diagnosis/i), "Acute bronchitis");
    await user.click(screen.getByRole("button", { name: /add medication/i }));
    await user.type(screen.getByLabelText(/medication name/i), "Azithromycin");
    await user.type(screen.getByLabelText(/category/i), "Antibiotic");
    await user.type(screen.getByLabelText(/dosage/i), "500mg daily");
    await user.type(screen.getByLabelText(/duration/i), "5 days");
    await user.type(
      screen.getByLabelText(/instructions/i),
      "Hydrate and rest"
    );
    await user.click(
      screen.getByRole("button", { name: /complete consultation/i })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/doctor/consultation/44/complete",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            diagnosis: "Acute bronchitis",
            medications: [
              {
                name: "Azithromycin",
                category: "Antibiotic",
                dosage: "500mg daily",
                duration: "5 days",
              },
            ],
            instructions: "Hydrate and rest",
          }),
        })
      );
      expect(pushMock).toHaveBeenCalledWith("/doctor/queue");
    });
  });
});
