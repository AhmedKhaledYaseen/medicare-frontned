"use client";

import {
  Activity,
  FileClock,
  Play,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { formatSlotTime } from "@/lib/format/dates";
import { APPOINTMENT_STATUS_LABELS, QUEUE_STATUS_LABELS } from "@/lib/format/labels";
import { cn } from "@/lib/utils";
import {
  useCallNextMutation,
  useDoctorLiveQueue,
  useUpdateAppointmentStatusMutation,
} from "../api";

export function LiveQueueBoard() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useDoctorLiveQueue();
  const callNext = useCallNextMutation();
  const updateStatus = useUpdateAppointmentStatusMutation();

  const items = data ?? [];
  const inConsultation = items.find(
    (a) => a.queueStatus === "InConsultation"
  );
  const waiting = items.filter((a) => a.queueStatus === "Waiting");
  const finished = items.filter(
    (a) =>
      a.queueStatus !== "InConsultation" && a.queueStatus !== "Waiting"
  );

  function executeCallNext() {
    callNext.mutate(undefined, {
      onSuccess: (nextAppt) => {
        setConfirmOpen(false);
        toast.success(
          `Called ${nextAppt.patientName} (Queue #${nextAppt.queueNumber ?? "-"})`
        );
      },
      onError: (err) => {
        setConfirmOpen(false);
        toast.error(
          isApiError(err) ? err.message : "Could not call next patient."
        );
      },
    });
  }

  function handleCallNextClick() {
    if (inConsultation) {
      setConfirmOpen(true);
      return;
    }
    executeCallNext();
  }

  function handleStatusChange(id: number, status: "NoShow" | "Cancelled") {
    updateStatus.mutate(
      { id, status },
      {
        onSuccess: () =>
          toast.success(`Appointment marked ${APPOINTMENT_STATUS_LABELS[status]}`),
        onError: (err) =>
          toast.error(
            isApiError(err) ? err.message : "Could not update status."
          ),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Live Queue</h1>
          <p className="text-sm text-slate-600">
            Auto-refreshes every 10 seconds. Call the next patient or open the active consultation.
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          disabled={callNext.isPending || waiting.length === 0}
          onClick={handleCallNextClick}
          className="gap-2 bg-teal-600 text-white hover:bg-teal-700"
        >
          <Play className="h-4 w-4" />
          {callNext.isPending ? "Calling..." : "Call Next Patient"}
        </Button>
      </div>

      {isLoading ? (
        <LoadingState rows={3} label="Loading today's queue" />
      ) : isError ? (
        <ErrorState
          message={
            isApiError(error) ? error.message : "Could not load live queue."
          }
          onRetry={() => refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title="No patients in today's queue"
          description="Confirmed bookings for today appear here automatically."
        />
      ) : (
        <div className="space-y-6">
          {inConsultation ? (
            <Card className="border-emerald-300 bg-emerald-50/40">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-emerald-900">
                  <Stethoscope className="h-4 w-4" />
                  Currently In Consultation
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-slate-900">
                      {inConsultation.familyMemberName ??
                        inConsultation.patientName}
                    </span>
                    <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                      Queue #{inConsultation.queueNumber}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">
                    Slot {formatSlotTime(inConsultation.startTime)}
                    {inConsultation.notes ? ` · ${inConsultation.notes}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {inConsultation.patientId !== null ? (
                    <Link
                      href={`/doctor/patients/${inConsultation.patientId}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <FileClock className="mr-1.5 h-4 w-4" />
                      Patient History
                    </Link>
                  ) : null}
                  <Link
                    href={`/doctor/consultation/${inConsultation.id}`}
                    className={cn(
                      buttonVariants({ size: "sm" }),
                      "bg-emerald-700 text-white hover:bg-emerald-800"
                    )}
                  >
                    Open Consultation
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Waiting ({waiting.length})
            </h2>
            {waiting.length === 0 ? (
              <p className="text-sm text-slate-500">No patients waiting.</p>
            ) : (
              waiting.map((appt) => (
                <Card key={appt.id} className="border-slate-200 bg-white">
                  <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">
                          #{appt.queueNumber ?? "-"}
                        </Badge>
                        <span className="font-semibold text-slate-900">
                          {appt.familyMemberName ?? appt.patientName}
                        </span>
                        {appt.isEmergency ? (
                          <Badge variant="destructive">Emergency</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-600">
                        {formatSlotTime(appt.startTime)}
                        {appt.notes ? ` · ${appt.notes}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {appt.patientId !== null ? (
                        <Link
                          href={`/doctor/patients/${appt.patientId}`}
                          className={buttonVariants({
                            variant: "ghost",
                            size: "sm",
                          })}
                        >
                          History
                        </Link>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updateStatus.isPending}
                        onClick={() => handleStatusChange(appt.id, "NoShow")}
                      >
                        No Show
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={updateStatus.isPending}
                        onClick={() => handleStatusChange(appt.id, "Cancelled")}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {finished.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Completed / Other ({finished.length})
              </h2>
              {finished.map((appt) => (
                <Card
                  key={appt.id}
                  className="border-slate-200 bg-slate-50/70"
                >
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-slate-500" />
                      <span className="font-medium text-slate-800">
                        {appt.familyMemberName ?? appt.patientName}
                      </span>
                      <Badge variant="outline">
                        {appt.queueStatus
                          ? QUEUE_STATUS_LABELS[appt.queueStatus]
                          : APPOINTMENT_STATUS_LABELS[appt.status]}
                      </Badge>
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatSlotTime(appt.startTime)}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Call next patient?</AlertDialogTitle>
            <AlertDialogDescription>
              Calling the next patient will automatically complete the active consultation for{" "}
              <strong>
                {inConsultation?.familyMemberName ?? inConsultation?.patientName}
              </strong>
              . If you still need to save a diagnosis or prescription, open the consultation first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={callNext.isPending}
              onClick={executeCallNext}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              Confirm &amp; Call Next
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
