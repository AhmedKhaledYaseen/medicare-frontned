"use client";

import { Calendar, FileText, Pill } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MedicalRecordDto } from "@/lib/api/types";
import { formatDisplayDate } from "@/lib/format/dates";

export function RecordCard({ record }: { record: MedicalRecordDto }) {
  const medCount = record.medications?.length ?? 0;

  return (
    <Card className="border-slate-200 bg-white">
      <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">{record.diagnosis}</h3>
            {record.familyMemberName ? (
              <Badge variant="secondary">For {record.familyMemberName}</Badge>
            ) : null}
          </div>
          <p className="text-sm text-teal-700">
            {record.doctorName} · {record.doctorSpecialization}
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDisplayDate(record.visitDate)}
            </span>
            <span className="flex items-center gap-1">
              <Pill className="h-3.5 w-3.5" />
              {medCount} medication{medCount === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <Link
          href={`/patient/records/${record.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <FileText className="mr-1.5 h-4 w-4" />
          Open record
        </Link>
      </CardContent>
    </Card>
  );
}
