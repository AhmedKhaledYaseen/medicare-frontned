"use client";

import { Calendar, Clock, MapPin, User } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AppointmentDto } from "@/lib/api/types";
import { formatDisplayDate, formatSlotTime } from "@/lib/format/dates";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/format/labels";
import { formatMoney } from "@/lib/format/money";

const STATUS_BADGE_STYLE: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  Confirmed: "bg-teal-50 text-teal-800 border-teal-200",
  InProgress: "bg-emerald-100 text-emerald-900 border-emerald-300",
  Completed: "bg-slate-100 text-slate-800 border-slate-200",
  Cancelled: "bg-red-50 text-red-800 border-red-200",
  NoShow: "bg-orange-50 text-orange-800 border-orange-200",
};

export function AppointmentCard({
  appointment,
}: {
  appointment: AppointmentDto;
}) {
  return (
    <Card className="border-slate-200 bg-white">
      <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">
              {appointment.doctorName}
            </h3>
            <Badge
              variant="outline"
              className={STATUS_BADGE_STYLE[appointment.status] ?? ""}
            >
              {APPOINTMENT_STATUS_LABELS[appointment.status]}
            </Badge>
            {appointment.queueNumber !== null ? (
              <Badge variant="secondary">Queue #{appointment.queueNumber}</Badge>
            ) : null}
          </div>
          <p className="text-sm text-teal-700">{appointment.specialization}</p>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDisplayDate(appointment.appointmentDate)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatSlotTime(appointment.startTime)}
            </span>
            {appointment.clinicName ? (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {appointment.clinicName}
              </span>
            ) : null}
            {appointment.familyMemberName ? (
              <span className="flex items-center gap-1 text-teal-800">
                <User className="h-3.5 w-3.5" />
                For {appointment.familyMemberName}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
          <span className="text-sm font-semibold text-slate-900">
            {formatMoney(appointment.consultationFee)}
          </span>
          <Link
            href={`/patient/appointments/${appointment.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View details
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
