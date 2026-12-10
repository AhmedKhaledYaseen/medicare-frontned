import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { NotificationsBell } from "@/components/layout/notifications-bell";
import { NotificationsList } from "../components/notifications-list";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

describe("NotificationsBell and NotificationsList", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("NotificationsBell renders unread badge count and links to role notifications page", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: { unreadCount: 3 },
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    renderWithQuery(<NotificationsBell role="Patient" />);

    expect(await screen.findByText("3")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /notifications/i });
    expect(link).toHaveAttribute("href", "/patient/notifications");
  });

  test("NotificationsList marks unread item read and deletes notification", async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith("/api/bff/notification")) {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "ok",
            data: [
              {
                id: 11,
                title: "Appointment Confirmed",
                message: "Your visit with Dr. Karim is confirmed.",
                isRead: false,
                createdAt: "2026-12-10T10:00:00Z",
              },
              {
                id: 12,
                title: "Queue Reminder",
                message: "2 patients ahead of you.",
                isRead: true,
                createdAt: "2026-12-10T09:00:00Z",
              },
            ],
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/notification/11/read") && init?.method === "PUT") {
        return new Response(
          JSON.stringify({
            isSuccess: true,
            message: "Read",
            data: {
              id: 11,
              title: "Appointment Confirmed",
              message: "Your visit with Dr. Karim is confirmed.",
              isRead: true,
              createdAt: "2026-12-10T10:00:00Z",
            },
            statusCode: 200,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (u.endsWith("/api/bff/notification/12") && init?.method === "DELETE") {
        return new Response(
          JSON.stringify({ isSuccess: true, message: "Deleted", data: null, statusCode: 200 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ isSuccess: true, data: null }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<NotificationsList />);

    expect(await screen.findByText("Appointment Confirmed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /mark as read/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/notification/11/read",
        expect.objectContaining({ method: "PUT" })
      );
    });

    const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
    await user.click(deleteButtons[1]);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bff/notification/12",
        expect.objectContaining({ method: "DELETE" })
      );
    });
  });
});
