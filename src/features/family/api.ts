"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateFamilyMemberDto, FamilyMemberDto } from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const familyKeys = {
  all: ["family-members"] as const,
};

export function useFamilyMembers() {
  return useQuery({
    queryKey: familyKeys.all,
    queryFn: () => bffFetch<FamilyMemberDto[]>("/patient/family-members"),
  });
}

export function useAddFamilyMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFamilyMemberDto) =>
      bffFetch<FamilyMemberDto>("/patient/family-members", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
    },
  });
}

export function useDeleteFamilyMemberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: number) =>
      bffFetch<null>(`/patient/family-members/${memberId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: familyKeys.all });
    },
  });
}
