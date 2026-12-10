"use client";

import { ArrowLeft, Calendar, Clock, FileText, MapPin } from "lucide-react";
import Link from "next/link";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LiveQueueTracker } from "@/features/queue/components/live-queue-tracker";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { isApiError } from "@/lib/api/errors";
import { formatDisplayDate, formatSlotTime } from "@/lib/format/dates";
import {
  APPOINTMENT_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  REFUND_STATUS_LABELS,
} from "@/lib/format/labels";
import { formatMoney } from "@/lib/format/money";
import { useAppointmentDetail } from "../api";
import { CancelAppointmentDialog } from "./cancel-dialog";
import { RescheduleAppointmentDialog } from "./reschedule-dialog";

export function AppointmentDetailView({ id }: { id: number }) {
  const { data, isLoading, isError, error, refetch } = useAppointmentDetail(id);

  if (isLoading) return <LoadingState rows={3} label="Loading appointment" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load appointment."
        }
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) return null;

  const isActive =
    data.status === "Pending" ||
    data.status === "Confirmed" ||
    data.status === "InProgress";
  const canModify = data.status === "Pending" || data.status === "Confirmed";

  return (
    <div className="space-y-6">
      <Link
        href="/patient/appointments"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to appointments
      </Link>

      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl">{data.doctorName}</CardTitle>
              <Badge variant="outline">
                {APPOINTMENT_STATUS_LABELS[data.status]}
              </Badge>
              {data.queueNumber !== null ? (
                <Badge variant="secondary">Queue #{data.queueNumber}</Badge>
              ) : null}
            </div>
            <p className="text-sm text-teal-700 mt-1">{data.specialization}</p>
          </div>

          {canModify ? (
            <div className="flex items-center gap-2">
              <RescheduleAppointmentDialog
                appointmentId={data.id}
                doctorId={data.doctorId}
              />
              <CancelAppointmentDialog appointmentId={data.id} />
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-4 text-sm text-slate-700">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-700" />
              <span>{formatDisplayDate(data.appointmentDate)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-teal-700" />
              <span>{formatSlotTime(data.startTime)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-700" />
              <span>{data.clinicName ?? "Clinic visit"}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span>Fee: {formatMoney(data.consultationFee)}</span>
            <span>Payment: {PAYMENT_STATUS_LABELS[data.paymentStatus]}</span>
            {data.refundStatus !== "None" ? (
              <span>Refund: {REFUND_STATUS_LABELS[data.refundStatus]}</span>
            ) : null}
            {data.familyMemberName ? (
              <span>Patient: {data.familyMemberName}</span>
            ) : null}
          </div>

          {data.notes ? (
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <span className="font-medium text-slate-900">Notes: </span>
              {data.notes}
            </div>
          ) : null}

          {data.cancellationReason ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <span className="font-medium">Cancellation reason: </span>
              {data.cancellationReason}
            </div>
          ) : null}

          {data.status === "Completed" ? (
            <div className="pt-1">
              <Link
                href="/patient/records"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <FileText className="mr-1.5 h-4 w-4" />
                View Medical Records
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <LiveQueueTracker appointmentId={data.id} enabled={isActive} />

      {data.status === "Completed" ? (
        <ReviewForm doctorId={data.doctorId} appointmentId={data.id} />
      ) : null}
    </div>
  );
}
