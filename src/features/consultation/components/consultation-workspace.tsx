"use client";

import { AlertTriangle, ArrowLeft, History, User } from "lucide-react";
import Link from "next/link";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { formatDisplayDate, formatSlotTime } from "@/lib/format/dates";
import { useConsultationScreen } from "../api";
import { MedicationsEditor } from "./medications-editor";

export function ConsultationWorkspace({
  appointmentId,
}: {
  appointmentId: number;
}) {
  const { data, isLoading, isError, error, refetch } =
    useConsultationScreen(appointmentId);

  if (isLoading) return <LoadingState rows={3} label="Loading consultation" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load consultation."
        }
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) return null;

  const { appointment, patient, previousVisits, previousDiagnoses } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/doctor/queue"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to live queue
        </Link>
        {patient.patientId !== null ? (
          <Link
            href={`/doctor/patients/${patient.patientId}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <History className="mr-1.5 h-4 w-4" />
            Full Patient History
          </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="h-4 w-4 text-teal-700" />
                {patient.fullName}
              </CardTitle>
              <p className="text-xs text-slate-500">
                Queue #{appointment.queueNumber ?? "-"} ·{" "}
                {formatSlotTime(appointment.startTime)}
              </p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                {patient.age > 0 ? (
                  <Badge variant="secondary">{patient.age} yrs</Badge>
                ) : null}
                {patient.gender ? (
                  <Badge variant="secondary">{patient.gender}</Badge>
                ) : null}
                {patient.bloodType ? (
                  <Badge variant="outline">Blood {patient.bloodType}</Badge>
                ) : null}
                {patient.isFamilyMember ? (
                  <Badge className="bg-teal-100 text-teal-800 hover:bg-teal-100">
                    Family Member
                  </Badge>
                ) : null}
              </div>

              {patient.allergies.length > 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <span className="flex items-center gap-1 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" /> Allergies
                  </span>
                  <p className="mt-1">{patient.allergies.join(", ")}</p>
                </div>
              ) : null}

              {patient.chronicConditions.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Chronic Conditions
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {patient.chronicConditions.join(", ")}
                  </p>
                </div>
              ) : null}

              {appointment.notes ? (
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Visit Notes
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {appointment.notes}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">Previous Visits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {previousDiagnoses.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {previousDiagnoses.map((d, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {d}
                    </Badge>
                  ))}
                </div>
              ) : null}

              {previousVisits.length === 0 ? (
                <p className="text-xs text-slate-500">No previous visits.</p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {previousVisits.map((visit) => (
                    <li
                      key={visit.appointmentId}
                      className="border-b border-slate-100 pb-2 last:border-none"
                    >
                      <p className="font-medium text-slate-800">
                        {formatDisplayDate(visit.visitDate)} · {visit.doctorName}
                      </p>
                      <p className="text-slate-600">
                        {visit.diagnosis ?? visit.chiefComplaint ?? "Routine visit"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {appointment.status === "InProgress" &&
          appointment.queueStatus === "InConsultation" ? (
            <MedicationsEditor appointmentId={appointmentId} />
          ) : (
            <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader>
                <CardTitle className="text-lg text-amber-900">
                  Consultation Not Active
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-amber-900">
                <p>
                  This appointment (currently{" "}
                  <strong>{appointment.status}</strong>) must be called in from
                  the live queue before completing the consultation.
                </p>
                <Link
                  href="/doctor/queue"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Open Live Queue
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
