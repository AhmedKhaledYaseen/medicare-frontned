import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { DoctorListItemDto } from "@/lib/api/types";
import { DoctorCard } from "../components/doctor-card";
import { DoctorSearchResults } from "../components/doctor-search-results";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const sampleDoctor: DoctorListItemDto = {
  id: 7,
  fullName: "Dr. Karim Mansour",
  specialization: "Cardiology",
  profileImageUrl: null,
  consultationFee: 350,
  averageRating: 4.9,
  totalReviews: 12,
  isAvailable: true,
  clinicName: "Medicare Demo Clinic",
  clinicArea: "Nasr City",
  isFavorited: false,
  latitude: null,
  longitude: null,
  distanceKm: null,
};

describe("DoctorCard & DoctorSearchResults review fixes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("DoctorCard links doctor name to profile and syncs isFavorited prop updates", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <DoctorCard doctor={sampleDoctor} canFavorite />
      </QueryClientProvider>
    );

    const nameLink = screen.getByRole("link", { name: "Dr. Karim Mansour" });
    expect(nameLink).toHaveAttribute("href", "/doctors/7");
    expect(
      screen.getByRole("button", { name: /add dr\. karim mansour to favorites/i })
    ).toBeInTheDocument();

    rerender(
      <QueryClientProvider client={client}>
        <DoctorCard doctor={{ ...sampleDoctor, isFavorited: true }} canFavorite />
      </QueryClientProvider>
    );
    expect(
      screen.getByRole("button", { name: /remove dr\. karim mansour from favorites/i })
    ).toBeInTheDocument();
  });

  test("DoctorCard renders safely when distanceKm is omitted (undefined)", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const withoutDistance = {
      ...sampleDoctor,
      distanceKm: undefined as unknown as number | null,
    };
    render(
      <QueryClientProvider client={client}>
        <DoctorCard doctor={withoutDistance} />
      </QueryClientProvider>
    );
    expect(screen.getByText("Dr. Karim Mansour")).toBeInTheDocument();
    expect(screen.queryByText(/km away/i)).not.toBeInTheDocument();
  });

  test("DoctorSearchResults resets DoctorFilters inputs when initialFilters prop clears", () => {
    const pagination = { totalCount: 1, page: 1, pageSize: 12, totalPages: 1 };
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <DoctorSearchResults
          initialFilters={{ search: "Karim", page: 1 }}
          initialDoctors={[sampleDoctor]}
          initialPagination={pagination}
          specializations={["Cardiology"]}
          canFavorite={false}
        />
      </QueryClientProvider>
    );

    expect(screen.getByLabelText(/search name or specialty/i)).toHaveValue("Karim");

    rerender(
      <QueryClientProvider client={client}>
        <DoctorSearchResults
          initialFilters={{ page: 1 }}
          initialDoctors={[sampleDoctor]}
          initialPagination={pagination}
          specializations={["Cardiology"]}
          canFavorite={false}
        />
      </QueryClientProvider>
    );

    expect(screen.getByLabelText(/search name or specialty/i)).toHaveValue("");
  });
});
