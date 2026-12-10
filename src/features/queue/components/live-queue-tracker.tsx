"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Activity, CheckCircle2, Clock, Users } from "lucide-react";
import { useEffect, useRef } from "react";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { QUEUE_STATUS_LABELS } from "@/lib/format/labels";
import { useLiveQueueTracker } from "../api";

export function LiveQueueTracker({
  appointmentId,
  enabled,
}: {
  appointmentId: number;
  enabled: boolean;
}) {
  const queryClient = useQueryClient();
  const syncedCompletedRef = useRef(false);
  const { data, isLoading, isError, error, refetch } = useLiveQueueTracker(
    appointmentId,
    enabled
  );

  useEffect(() => {
    if (data?.myQueueStatus === "Completed" && !syncedCompletedRef.current) {
      syncedCompletedRef.current = true;
      queryClient.invalidateQueries({
        queryKey: ["appointments", "detail", appointmentId],
      });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    }
  }, [appointmentId, data?.myQueueStatus, queryClient]);

  if (!enabled) return null;
  if (isLoading) return <LoadingState rows={1} label="Loading live queue" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load live queue."
        }
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) return null;

  const isTurn = data.myQueueStatus === "InConsultation";
  const isDone = data.myQueueStatus === "Completed";

  return (
    <Card
      className={
        isTurn
          ? "border-emerald-300 bg-emerald-50/50"
          : "border-teal-200 bg-white"
      }
    >
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Activity className="h-5 w-5 text-teal-700" />
          Live Queue Tracker
        </CardTitle>
        {data.myQueueStatus ? (
          <Badge
            className={
              isTurn
                ? "bg-emerald-600 text-white hover:bg-emerald-600"
                : "bg-teal-100 text-teal-800 hover:bg-teal-100"
            }
          >
            {QUEUE_STATUS_LABELS[data.myQueueStatus]}
          </Badge>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {isTurn ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-100/70 p-4 text-emerald-900">
            <p className="font-semibold">
              It is your turn! Please proceed to {data.doctorName}&apos;s consultation room.
            </p>
          </div>
        ) : isDone ? (
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-800">
            <CheckCircle2 className="h-5 w-5 text-teal-700 shrink-0" />
            <p className="font-medium">
              Consultation completed with {data.doctorName}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Your Number</p>
              <p className="text-2xl font-bold text-teal-700">
                #{data.myQueueNumber}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Now Serving</p>
              <p className="text-2xl font-bold text-slate-900">
                #{data.currentServingNumber}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> Queue Position
              </p>
              <p className="text-lg font-semibold text-slate-900">
                {data.patientsAheadOfMe} ahead
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Est. Wait
              </p>
              <p className="text-lg font-semibold text-slate-900">
                {data.estimatedWaitTimeMinutes} min
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
