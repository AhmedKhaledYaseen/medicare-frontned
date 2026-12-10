import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { LiveQueueTrackerDto } from "@/lib/api/types";
import { LiveQueueTracker } from "../components/live-queue-tracker";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    client,
    ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>),
  };
}

function mockTrackerResponse(data: LiveQueueTrackerDto) {
  globalThis.fetch = vi.fn(async () =>
    new Response(
      JSON.stringify({ isSuccess: true, message: "ok", data, statusCode: 200 }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )
  ) as unknown as typeof fetch;
}

describe("LiveQueueTracker", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("renders Waiting state with queue number, now serving, ahead count, and wait time", async () => {
    mockTrackerResponse({
      appointmentId: 50,
      myQueueNumber: 4,
      currentServingNumber: 1,
      patientsAheadOfMe: 2,
      estimatedWaitTimeMinutes: 30,
      myQueueStatus: "Waiting",
      doctorName: "Dr. Karim Mansour",
    });

    renderWithQuery(<LiveQueueTracker appointmentId={50} enabled />);

    expect(await screen.findByText("#4")).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText(/2 ahead/i)).toBeInTheDocument();
    expect(screen.getByText(/30 min/i)).toBeInTheDocument();
  });

  test('renders InConsultation state highlighting "It is your turn"', async () => {
    mockTrackerResponse({
      appointmentId: 50,
      myQueueNumber: 4,
      currentServingNumber: 4,
      patientsAheadOfMe: 0,
      estimatedWaitTimeMinutes: 0,
      myQueueStatus: "InConsultation",
      doctorName: "Dr. Karim Mansour",
    });

    renderWithQuery(<LiveQueueTracker appointmentId={50} enabled />);

    expect(await screen.findByText(/it is your turn/i)).toBeInTheDocument();
  });

  test("renders Completed state without active wait countdown and invalidates appointment detail", async () => {
    mockTrackerResponse({
      appointmentId: 50,
      myQueueNumber: 4,
      currentServingNumber: 4,
      patientsAheadOfMe: 0,
      estimatedWaitTimeMinutes: 0,
      myQueueStatus: "Completed",
      doctorName: "Dr. Karim Mansour",
    });

    const { client } = renderWithQuery(
      <LiveQueueTracker appointmentId={50} enabled />
    );
    const spy = vi.spyOn(client, "invalidateQueries");

    expect(await screen.findByText(/consultation completed/i)).toBeInTheDocument();
    expect(screen.queryByText(/ahead/i)).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith({
      queryKey: ["appointments", "detail", 50],
    });
  });
});
