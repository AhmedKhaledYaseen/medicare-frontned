import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ProfileImageUploader } from "../components/profile-image-uploader";

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("ProfileImageUploader", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test("rejects files larger than 3MB and non-jpg/png mime types before calling fetch", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    renderWithQuery(
      <ProfileImageUploader currentUrl={null} onUploaded={vi.fn()} />
    );

    const input = screen.getByLabelText(/upload photo/i) as HTMLInputElement;

    const pdfFile = new File(["pdf-bytes"], "license.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(input, { target: { files: [pdfFile] } });
    expect(
      await screen.findByText(/only jpg and png images are supported/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    const bigFile = new File([new Uint8Array(3 * 1024 * 1024 + 10)], "big.png", {
      type: "image/png",
    });
    fireEvent.change(input, { target: { files: [bigFile] } });
    expect(
      await screen.findByText(/3 mb or smaller/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('uploads valid png via FormData field "file" and returns uploaded url', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          isSuccess: true,
          message: "Image uploaded successfully",
          data: { url: "http://localhost:5002/uploads/profiles/pic.png" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const onUploaded = vi.fn();
    renderWithQuery(
      <ProfileImageUploader currentUrl={null} onUploaded={onUploaded} />
    );

    const input = screen.getByLabelText(/upload photo/i) as HTMLInputElement;
    const validPng = new File(["png-content"], "avatar.png", {
      type: "image/png",
    });
    fireEvent.change(input, { target: { files: [validPng] } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as unknown as [
        string,
        RequestInit,
      ];
      expect(url).toBe("/api/bff/upload/profile-image");
      expect(init.method).toBe("POST");
      expect(init.body).toBeInstanceOf(FormData);
      expect((init.body as FormData).get("file")).toBeInstanceOf(File);
      expect(onUploaded).toHaveBeenCalledWith(
        "http://localhost:5002/uploads/profiles/pic.png"
      );
    });
  });
});
