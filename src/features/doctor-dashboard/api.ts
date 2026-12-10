"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AppointmentDto,
  AppointmentStatus,
  DoctorDashboardDto,
  UpdateAppointmentStatusDto,
} from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const doctorDashKeys = {
  all: ["doctor-dashboard"] as const,
  stats: () => [...doctorDashKeys.all, "stats"] as const,
  liveQueue: (status?: string) =>
    [...doctorDashKeys.all, "live-queue", status ?? "all"] as const,
  appointments: (date?: string, status?: string) =>
    [...doctorDashKeys.all, "appointments", date ?? "", status ?? ""] as const,
};

export function useDoctorDashboard() {
  return useQuery({
    queryKey: doctorDashKeys.stats(),
    queryFn: () => bffFetch<DoctorDashboardDto>("/doctor/dashboard"),
  });
}

export function useDoctorLiveQueue(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return useQuery({
    queryKey: doctorDashKeys.liveQueue(status),
    queryFn: () => bffFetch<AppointmentDto[]>(`/doctor/live-queue${qs}`),
    refetchInterval: 10_000,
  });
}

export function useCallNextMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      bffFetch<AppointmentDto>("/appointment/queue/call-next", {
        method: "POST",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: doctorDashKeys.all });
    },
  });
}

export function useUpdateAppointmentStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: number;
      status: UpdateAppointmentStatusDto["status"];
    }) =>
      bffFetch<AppointmentDto>(`/appointment/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: doctorDashKeys.all });
    },
  });
}

export function useDoctorAppointments(
  date?: string,
  status?: AppointmentStatus | ""
) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (status) params.set("status", status);
  const qs = params.toString() ? `?${params.toString()}` : "";

  return useQuery({
    queryKey: doctorDashKeys.appointments(date, status),
    queryFn: () => bffFetch<AppointmentDto[]>(`/appointment/doctor${qs}`),
  });
}
