"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AvailableSlotDto,
  DoctorListItemDto,
  PaginationMeta,
  ReviewDto,
} from "@/lib/api/types";
import { bffFetch, bffFetchPaginated } from "@/lib/client/http";

export interface DoctorFilterParams {
  specialization?: string;
  search?: string;
  government?: string;
  area?: string;
  gender?: string;
  minFee?: string;
  maxFee?: string;
  minRating?: string;
  userLat?: string;
  userLng?: string;
  page?: number;
  pageSize?: number;
}

export function buildDoctorQueryString(params: DoctorFilterParams): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const doctorKeys = {
  all: ["doctors"] as const,
  list: (params: DoctorFilterParams) => [...doctorKeys.all, "list", params] as const,
  specializations: () => [...doctorKeys.all, "specializations"] as const,
  availableSlots: (doctorId: number, date: string) =>
    [...doctorKeys.all, "slots", doctorId, date] as const,
  reviews: (doctorId: number) => [...doctorKeys.all, "reviews", doctorId] as const,
  favorites: () => [...doctorKeys.all, "favorites"] as const,
};

export function useDoctorsQuery(
  params: DoctorFilterParams,
  initialData?: { items: DoctorListItemDto[]; pagination: PaginationMeta }
) {
  const qs = buildDoctorQueryString(params);
  return useQuery({
    queryKey: doctorKeys.list(params),
    queryFn: () => bffFetchPaginated<DoctorListItemDto[]>(`/doctor${qs}`),
    initialData,
  });
}

export function useSpecializationsQuery(initialData?: string[]) {
  return useQuery({
    queryKey: doctorKeys.specializations(),
    queryFn: () => bffFetch<string[]>("/doctor/specializations"),
    initialData,
  });
}

export function useAvailableSlotsQuery(doctorId: number, date: string) {
  return useQuery({
    queryKey: doctorKeys.availableSlots(doctorId, date),
    queryFn: () =>
      bffFetch<AvailableSlotDto[]>(
        `/doctor/${doctorId}/available-slots?date=${encodeURIComponent(date)}`
      ),
    enabled: Boolean(doctorId && date),
  });
}

export function useDoctorReviewsQuery(
  doctorId: number,
  initialData?: ReviewDto[]
) {
  return useQuery({
    queryKey: doctorKeys.reviews(doctorId),
    queryFn: () => bffFetch<ReviewDto[]>(`/review/doctor/${doctorId}`),
    initialData,
  });
}

export function useToggleFavoriteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (doctorId: number) =>
      bffFetch<boolean>(`/patient/favorite/${doctorId}`, {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: doctorKeys.all });
    },
  });
}
