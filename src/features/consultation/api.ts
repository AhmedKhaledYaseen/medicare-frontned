"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { doctorDashKeys } from "@/features/doctor-dashboard/api";
import type {
  CompleteConsultationDto,
  ConsultationScreenDto,
  MedicalRecordDto,
  PatientHistoryDto,
} from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const consultationKeys = {
  screen: (appointmentId: number) =>
    ["consultation", "screen", appointmentId] as const,
  history: (patientId: number) =>
    ["consultation", "patient-history", patientId] as const,
};

export function useConsultationScreen(appointmentId: number) {
  return useQuery({
    queryKey: consultationKeys.screen(appointmentId),
    queryFn: () =>
      bffFetch<ConsultationScreenDto>(`/doctor/consultation/${appointmentId}`),
    enabled: Number.isFinite(appointmentId) && appointmentId > 0,
  });
}

export function useCompleteConsultationMutation(appointmentId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CompleteConsultationDto) =>
      bffFetch<MedicalRecordDto>(
        `/doctor/consultation/${appointmentId}/complete`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: doctorDashKeys.all });
      queryClient.invalidateQueries({ queryKey: ["records"] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
  });
}

export function usePatientHistory(patientId: number) {
  return useQuery({
    queryKey: consultationKeys.history(patientId),
    queryFn: () =>
      bffFetch<PatientHistoryDto>(`/doctor/patients/${patientId}/history`),
    enabled: Number.isFinite(patientId) && patientId > 0,
  });
}
