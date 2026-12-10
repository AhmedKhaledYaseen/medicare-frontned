import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SlotPicker } from "../components/slot-picker";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("SlotPicker", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    vi.useRealTimers();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("renders available and booked slots, disables booked slots, and allows selecting past-hour slots on today with an earlier-today badge", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 10, 13, 0, 0));

    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: [
            { date: "2026-12-10T00:00:00", time: "09:00:00", isAvailable: true },
            { date: "2026-12-10T00:00:00", time: "13:20:00", isAvailable: false },
            { date: "2026-12-10T00:00:00", time: "15:00:00", isAvailable: true },
          ],
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const onSelectSlot = vi.fn();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderWithQuery(
      <SlotPicker
        doctorId={1}
        selectedDate="2026-12-10"
        selectedSlot={null}
        onDateChange={vi.fn()}
        onSelectSlot={onSelectSlot}
      />
    );

    const morningSlot = await screen.findByRole("button", { name: /9:00 AM/i });
    const bookedSlot = screen.getByRole("button", { name: /1:20 PM/i });
    const afternoonSlot = screen.getByRole("button", { name: /3:00 PM/i });

    expect(bookedSlot).toBeDisabled();
    expect(morningSlot).toBeEnabled();
    expect(morningSlot).toHaveTextContent(/earlier today/i);

    await user.click(morningSlot);
    expect(onSelectSlot).toHaveBeenCalledWith("09:00:00");

    await user.click(afternoonSlot);
    expect(onSelectSlot).toHaveBeenCalledWith("15:00:00");
  });
});
