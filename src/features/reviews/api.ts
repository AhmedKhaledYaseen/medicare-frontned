"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { doctorKeys } from "@/features/doctors/api";
import type { CreateReviewDto, ReviewDto } from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export function useCreateReviewMutation(doctorId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReviewDto) =>
      bffFetch<ReviewDto>("/review", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: doctorKeys.reviews(doctorId) });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
  });
}
