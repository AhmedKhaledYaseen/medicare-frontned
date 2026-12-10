"use client";

import { useQuery } from "@tanstack/react-query";
import { doctorKeys } from "@/features/doctors/api";
import type { DoctorListItemDto } from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export function useFavoriteDoctors() {
  return useQuery({
    queryKey: doctorKeys.favorites(),
    queryFn: () => bffFetch<DoctorListItemDto[]>("/patient/favorites"),
  });
}
