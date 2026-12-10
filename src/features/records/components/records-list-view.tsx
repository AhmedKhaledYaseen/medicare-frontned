"use client";

import { FileText } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { isApiError } from "@/lib/api/errors";
import { usePatientRecords } from "../api";
import { RecordCard } from "./record-card";

export function RecordsListView({ patientId }: { patientId: number | null }) {
  const { data, isLoading, isError, error, refetch } =
    usePatientRecords(patientId);

  if (patientId === null) {
    return (
      <ErrorState
        title="Patient profile missing"
        message="Your account session has no patient profile ID."
      />
    );
  }

  if (isLoading) return <LoadingState rows={3} label="Loading medical records" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load medical records."
        }
        onRetry={() => refetch()}
      />
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" />}
        title="No medical records yet"
        description="Completed doctor consultations and prescriptions will appear here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {data.map((rec) => (
        <RecordCard key={rec.id} record={rec} />
      ))}
    </div>
  );
}
