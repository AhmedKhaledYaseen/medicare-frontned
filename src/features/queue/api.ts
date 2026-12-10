"use client";

import { useQuery } from "@tanstack/react-query";
import type { LiveQueueTrackerDto } from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export const queueKeys = {
  tracker: (appointmentId: number) => ["queue", "tracker", appointmentId] as const,
};

export function useLiveQueueTracker(appointmentId: number, enabled: boolean) {
  return useQuery({
    queryKey: queueKeys.tracker(appointmentId),
    queryFn: () =>
      bffFetch<LiveQueueTrackerDto>(
        `/appointment/queue/tracker/${appointmentId}`
      ),
    refetchInterval: enabled ? 10_000 : false,
    enabled,
  });
}
