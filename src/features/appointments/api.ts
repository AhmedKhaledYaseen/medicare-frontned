"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { doctorKeys } from "@/features/doctors/api";
import { queueKeys } from "@/features/queue/api";
import type {
  AppointmentDto,
  CancelAppointmentDto,
  RescheduleAppointmentDto,
} from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const appointmentKeys = {
  all: ["appointments"] as const,
  patientList: (filter: string) =>
    [...appointmentKeys.all, "patient", filter] as const,
  detail: (id: number) => [...appointmentKeys.all, "detail", id] as const,
};

export function usePatientAppointments(filter: "upcoming" | "completed" | "cancelled") {
  return useQuery({
    queryKey: appointmentKeys.patientList(filter),
    queryFn: () =>
      bffFetch<AppointmentDto[]>(`/appointment/patient?filter=${filter}`),
  });
}

export function useAppointmentDetail(id: number) {
  return useQuery({
    queryKey: appointmentKeys.detail(id),
    queryFn: () => bffFetch<AppointmentDto>(`/appointment/${id}`),
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function useCancelAppointmentMutation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CancelAppointmentDto) =>
      bffFetch<AppointmentDto>(`/appointment/${id}/cancel`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appointmentKeys.all });
      queryClient.invalidateQueries({ queryKey: queueKeys.tracker(id) });
    },
  });
}

export function useRescheduleAppointmentMutation(
  id: number,
  doctorId: number
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RescheduleAppointmentDto) =>
      bffFetch<AppointmentDto>(`/appointment/${id}/reschedule`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appointmentKeys.all });
      queryClient.invalidateQueries({ queryKey: queueKeys.tracker(id) });
      queryClient.invalidateQueries({ queryKey: doctorKeys.all });
      void doctorId;
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: doctorKeys.all });
    },
  });
}
