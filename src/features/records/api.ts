"use client";

import { useQuery } from "@tanstack/react-query";
import type { MedicalRecordDto } from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const recordKeys = {
  all: ["records"] as const,
  byPatient: (patientId: number) =>
    [...recordKeys.all, "patient", patientId] as const,
  detail: (id: number) => [...recordKeys.all, "detail", id] as const,
};

export function usePatientRecords(patientId: number | null) {
  return useQuery({
    queryKey: recordKeys.byPatient(patientId ?? 0),
    queryFn: () =>
      bffFetch<MedicalRecordDto[]>(`/medicalrecord/patient/${patientId}`),
    enabled: typeof patientId === "number" && patientId > 0,
  });
}

export function useMedicalRecordDetail(id: number) {
  return useQuery({
    queryKey: recordKeys.detail(id),
    queryFn: () => bffFetch<MedicalRecordDto>(`/medicalrecord/${id}`),
    enabled: Number.isFinite(id) && id > 0,
  });
}
