import { cookies, headers } from "next/headers";
import {
  buildDoctorQueryString,
  type DoctorFilterParams,
} from "@/features/doctors/query";
import { DoctorSearchResults } from "@/features/doctors/components/doctor-search-results";
import type { DoctorListItemDto, PaginationMeta } from "@/lib/api/types";
import { backendFetch } from "@/lib/server/backend";
import {
  readAccessTokenFromHeadersOrCookies,
  readSessionFromHeadersOrCookies,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

type SearchParamsInput = Promise<Record<string, string | string[] | undefined>>;

function pickFirst(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function DoctorsDirectoryPage({
  searchParams,
}: {
  searchParams: SearchParamsInput;
}) {
  const sp = await searchParams;
  const pageRaw = pickFirst(sp.page);
  const filters: DoctorFilterParams = {
    specialization: pickFirst(sp.specialization),
    search: pickFirst(sp.search),
    government: pickFirst(sp.government),
    area: pickFirst(sp.area),
    gender: pickFirst(sp.gender),
    minFee: pickFirst(sp.minFee),
    maxFee: pickFirst(sp.maxFee),
    minRating: pickFirst(sp.minRating),
    userLat: pickFirst(sp.userLat),
    userLng: pickFirst(sp.userLng),
    page: pageRaw ? Number.parseInt(pageRaw, 10) || 1 : 1,
    pageSize: 12,
  };

  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const user = readSessionFromHeadersOrCookies(headerStore, cookieStore);
  const token = readAccessTokenFromHeadersOrCookies(headerStore, cookieStore);

  const qs = buildDoctorQueryString(filters);
  const [doctorsRes, specsRes] = await Promise.all([
    backendFetch<DoctorListItemDto[]>(`/api/doctor${qs}`, { token }),
    backendFetch<string[]>("/api/doctor/specializations"),
  ]);

  const items = doctorsRes.ok && doctorsRes.body?.data ? doctorsRes.body.data : [];
  const parseHeader = (name: string, fallback: number) => {
    const raw = doctorsRes.headers.get(name);
    const n = raw ? Number.parseInt(raw, 10) : NaN;
    return Number.isNaN(n) ? fallback : n;
  };
  const pagination: PaginationMeta = {
    totalCount: parseHeader("x-total-count", items.length),
    page: parseHeader("x-page", filters.page ?? 1),
    pageSize: parseHeader("x-page-size", 12),
    totalPages: parseHeader("x-total-pages", 1),
  };

  const specializations =
    specsRes.ok && specsRes.body?.data ? specsRes.body.data : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Find a Doctor
        </h1>
        <p className="text-sm text-slate-600">
          Filter specialists by clinic area, fee, rating, or nearby location.
        </p>
      </div>

      <DoctorSearchResults
        initialFilters={filters}
        initialDoctors={items}
        initialPagination={pagination}
        specializations={specializations}
        canFavorite={user?.role === "Patient"}
      />
    </div>
  );
}
