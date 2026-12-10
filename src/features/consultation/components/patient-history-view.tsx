"use client";

import { ArrowLeft, Calendar, FileText, Pill } from "lucide-react";
import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { formatDisplayDate } from "@/lib/format/dates";
import { usePatientHistory } from "../api";

export function PatientHistoryView({ patientId }: { patientId: number }) {
  const { data, isLoading, isError, error, refetch } =
    usePatientHistory(patientId);

  if (isLoading) return <LoadingState rows={3} label="Loading patient history" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load patient history."
        }
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      <Link
        href="/doctor/queue"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to live queue
      </Link>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-xl">{data.fullName}</CardTitle>
          <div className="flex flex-wrap gap-2 pt-1">
            {data.age > 0 ? (
              <Badge variant="secondary">{data.age} yrs</Badge>
            ) : null}
            {data.gender ? (
              <Badge variant="secondary">{data.gender}</Badge>
            ) : null}
            {data.bloodType ? (
              <Badge variant="outline">Blood {data.bloodType}</Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <h2 className="text-xs font-semibold uppercase text-slate-500">
              Chronic Conditions
            </h2>
            <p className="mt-1 text-slate-800">
              {data.chronicConditions.length > 0
                ? data.chronicConditions.join(", ")
                : "None recorded"}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase text-slate-500">
              Current Medications
            </h2>
            <p className="mt-1 text-slate-800">
              {data.currentMedications.length > 0
                ? data.currentMedications.join(", ")
                : "None recorded"}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Past Records</h2>
        {data.pastRecords.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No past medical records"
            description="No completed consultations are on file for this patient yet."
          />
        ) : (
          data.pastRecords.map((rec) => (
            <Card key={rec.id} className="border-slate-200 bg-white">
              <CardContent className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">
                    {rec.diagnosis}
                  </h3>
                  <Badge variant="outline" className="gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDisplayDate(rec.visitDate)}
                  </Badge>
                </div>
                <p className="text-xs text-teal-700">
                  {rec.doctorName} · {rec.doctorSpecialization}
                </p>
                {rec.instructions ? (
                  <p className="text-sm text-slate-700">{rec.instructions}</p>
                ) : null}
                {rec.medications && rec.medications.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rec.medications.map((m, idx) => (
                      <Badge key={idx} variant="secondary" className="gap-1">
                        <Pill className="h-3 w-3" />
                        {m.name} {m.dosage}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
