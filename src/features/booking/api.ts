"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { doctorKeys } from "@/features/doctors/api";
import type {
  AppointmentDto,
  CreateAppointmentDto,
  FamilyMemberDto,
} from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export function useBookingFamilyMembers(enabled: boolean) {
  return useQuery({
    queryKey: ["family-members"],
    queryFn: () => bffFetch<FamilyMemberDto[]>("/patient/family-members"),
    enabled,
  });
}

export function useCreateAppointmentMutation(
  doctorId: number,
  appointmentDate: string
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAppointmentDto) =>
      bffFetch<AppointmentDto>("/appointment", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: doctorKeys.availableSlots(doctorId, appointmentDate),
      });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: () => {
      queryClient.invalidateQueries({
        queryKey: doctorKeys.availableSlots(doctorId, appointmentDate),
      });
    },
  });
}
