"use client";

import { ArrowLeft, Calendar, Pill } from "lucide-react";
import Link from "next/link";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { formatDisplayDate } from "@/lib/format/dates";
import { useMedicalRecordDetail } from "../api";

export function RecordDetailView({ id }: { id: number }) {
  const { data, isLoading, isError, error, refetch } =
    useMedicalRecordDetail(id);

  if (isLoading) return <LoadingState rows={3} label="Loading medical record" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load medical record."
        }
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) return null;

  const hasVitals =
    data.bloodPressure || data.heartRate || data.weight;

  return (
    <div className="space-y-6">
      <Link
        href="/patient/records"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to medical records
      </Link>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl">{data.diagnosis}</CardTitle>
              <p className="text-sm text-teal-700 mt-1">
                {data.doctorName} · {data.doctorSpecialization}
              </p>
            </div>
            <Badge variant="outline" className="gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDisplayDate(data.visitDate)}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {data.instructions ? (
            <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-4 space-y-1">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                Care Instructions
              </h2>
              <p className="text-sm text-slate-800">{data.instructions}</p>
            </div>
          ) : null}

          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Pill className="h-4 w-4 text-teal-700" />
              Prescribed Medications
            </h2>
            {data.medications && data.medications.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Medication</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5">Dosage</th>
                      <th className="px-4 py-2.5">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.medications.map((med, idx) => (
                      <tr key={`${med.name}-${idx}`}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {med.name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {med.category || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {med.dosage || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {med.duration || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : data.prescription ? (
              <p className="text-sm text-slate-700">{data.prescription}</p>
            ) : (
              <p className="text-sm text-slate-500">No medications prescribed.</p>
            )}
          </div>

          {hasVitals ? (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
              {data.bloodPressure ? (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Blood Pressure</p>
                  <p className="font-semibold text-slate-900">
                    {data.bloodPressure}
                  </p>
                </div>
              ) : null}
              {data.heartRate ? (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Heart Rate</p>
                  <p className="font-semibold text-slate-900">
                    {data.heartRate}
                  </p>
                </div>
              ) : null}
              {data.weight ? (
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Weight</p>
                  <p className="font-semibold text-slate-900">{data.weight}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
