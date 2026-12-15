import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
  useSearchParams: () => new URLSearchParams(),
}));

import { DemoLoginButtons } from "../components/demo-login-buttons";
import { LoginForm } from "../components/login-form";
import { registerPatientSchema, sanitizeNextPath } from "../schemas";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("auth schemas, login form, and demo buttons", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    pushMock.mockReset();
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  test("sanitizeNextPath rejects external or protocol-relative URLs and cross-role paths", () => {
    expect(sanitizeNextPath("//evil.com", "Patient")).toBe("/patient");
    expect(sanitizeNextPath("/\\evil.com", "Patient")).toBe("/patient");
    expect(sanitizeNextPath("https://evil.com/steal", "Patient")).toBe("/patient");
    expect(sanitizeNextPath("/doctor/queue", "Patient")).toBe("/patient");
    expect(sanitizeNextPath("/patient/records", "Doctor")).toBe("/doctor");
    expect(sanitizeNextPath("/doctors/5", "Patient")).toBe("/doctors/5");
    expect(sanitizeNextPath("/patient/appointments/9", "Patient")).toBe(
      "/patient/appointments/9"
    );
  });

  test("registerPatientSchema enforces password >= 8 and matching confirmPassword", () => {
    const shortPass = registerPatientSchema.safeParse({
      name: "Layla",
      phone: "01090000020",
      age: 29,
      password: "short",
      confirmPassword: "short",
    });
    expect(shortPass.success).toBe(false);

    const mismatch = registerPatientSchema.safeParse({
      name: "Layla",
      phone: "01090000020",
      age: 29,
      password: "Password1",
      confirmPassword: "Password2",
    });
    expect(mismatch.success).toBe(false);

    const valid = registerPatientSchema.safeParse({
      name: "Layla",
      phone: "01090000020",
      age: 29,
      password: "Password1",
      confirmPassword: "Password1",
    });
    expect(valid.success).toBe(true);
  });

  test("LoginForm shows pending approval banner on 403 and rate-limit copy on 429", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            isSuccess: false,
            message: "Your account is waiting for administrator approval",
            statusCode: 403,
          }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            isSuccess: false,
            message: "Too many requests",
            statusCode: 429,
          }),
          { status: 429, headers: { "Content-Type": "application/json" } }
        )
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText(/phone number/i), "01090000010");
    await user.type(screen.getByLabelText(/password/i), "DemoPass#123");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(
      await screen.findByText(/waiting for administrator approval/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^sign in$/i }));
    expect(
      await screen.findByText(/too many attempts, wait a minute/i)
    ).toBeInTheDocument();
  });

  test("DemoLoginButtons posts to /api/session/demo with Patient or Doctor and navigates to role home", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "ok",
          data: {
            user: {
              userId: 5,
              fullName: "Dr. Karim",
              role: "Doctor",
              profileId: 1,
            },
          },
          statusCode: 200,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const user = userEvent.setup();
    renderWithQuery(<DemoLoginButtons />);

    await user.click(screen.getByRole("button", { name: /try as doctor/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/session/demo",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ role: "Doctor" }),
        })
      );
      expect(pushMock).toHaveBeenCalledWith("/doctor");
    });
  });
});
