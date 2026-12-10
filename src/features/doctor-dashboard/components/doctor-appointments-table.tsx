"use client";

import { Calendar } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isApiError } from "@/lib/api/errors";
import type { AppointmentStatus } from "@/lib/api/types";
import { formatDisplayDate, formatSlotTime } from "@/lib/format/dates";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/format/labels";
import { useDoctorAppointments } from "../api";

export function DoctorAppointmentsTable() {
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<AppointmentStatus | "">("");

  const { data, isLoading, isError, error, refetch } = useDoctorAppointments(
    date || undefined,
    status
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Appointments</h1>
        <p className="text-sm text-slate-600">
          Filter your clinic schedule by date and appointment status.
        </p>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardContent className="p-4 flex flex-wrap gap-4">
          <div className="space-y-1">
            <Label htmlFor="doc-appt-date">Date</Label>
            <Input
              id="doc-appt-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-1 min-w-44">
            <Label htmlFor="doc-appt-status">Status</Label>
            <select
              id="doc-appt-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as AppointmentStatus | "")
              }
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <option value="">All statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="InProgress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="NoShow">No Show</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState rows={3} label="Loading doctor appointments" />
      ) : isError ? (
        <ErrorState
          message={
            isApiError(error) ? error.message : "Could not load appointments."
          }
          onRetry={() => refetch()}
        />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No appointments found"
          description="No visits match the selected date and status filters."
        />
      ) : (
        <div className="space-y-3">
          {data.map((appt) => (
            <Card key={appt.id} className="border-slate-200 bg-white">
              <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {appt.familyMemberName ?? appt.patientName}
                    </span>
                    <Badge variant="outline">
                      {APPOINTMENT_STATUS_LABELS[appt.status]}
                    </Badge>
                    {appt.queueNumber !== null ? (
                      <Badge variant="secondary">#{appt.queueNumber}</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-600">
                    {formatDisplayDate(appt.appointmentDate)} ·{" "}
                    {formatSlotTime(appt.startTime)}
                    {appt.notes ? ` · ${appt.notes}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {appt.patientId !== null ? (
                    <Link
                      href={`/doctor/patients/${appt.patientId}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      History
                    </Link>
                  ) : null}
                  {appt.status === "InProgress" ? (
                    <Link
                      href={`/doctor/consultation/${appt.id}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      Consultation
                    </Link>
                  ) : appt.status === "Confirmed" ? (
                    <Link
                      href="/doctor/queue"
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                    >
                      Go to Queue
                    </Link>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
