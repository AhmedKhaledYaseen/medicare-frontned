"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  DoctorProfileDto,
  PatientProfileDto,
  QrCodeResponse,
  UpdateDoctorProfileDto,
  UpdatePatientProfileDto,
} from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const profileKeys = {
  patient: ["profile", "patient"] as const,
  doctor: ["profile", "doctor"] as const,
  doctorQr: ["profile", "doctor", "qr"] as const,
};

export function usePatientProfile() {
  return useQuery({
    queryKey: profileKeys.patient,
    queryFn: () => bffFetch<PatientProfileDto>("/patient/profile"),
  });
}

export function useUpdatePatientProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePatientProfileDto) =>
      bffFetch<PatientProfileDto>("/patient/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(profileKeys.patient, updated);
    },
  });
}

export function useDoctorProfile() {
  return useQuery({
    queryKey: profileKeys.doctor,
    queryFn: () => bffFetch<DoctorProfileDto>("/doctor/profile"),
  });
}

export function useUpdateDoctorProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateDoctorProfileDto) =>
      bffFetch<DoctorProfileDto>("/doctor/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(profileKeys.doctor, updated);
    },
  });
}

export function useDoctorQrCode() {
  return useQuery({
    queryKey: profileKeys.doctorQr,
    queryFn: () => bffFetch<QrCodeResponse>("/doctor/qr-code"),
  });
}
