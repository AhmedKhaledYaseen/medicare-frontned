"use client";

import { Calendar } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { usePatientAppointments } from "../api";
import { AppointmentCard } from "./appointment-card";

type FilterTab = "upcoming" | "completed" | "cancelled";

export function PatientAppointmentsView() {
  const [filter, setFilter] = useState<FilterTab>("upcoming");
  const { data, isLoading, isError, error, refetch } =
    usePatientAppointments(filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            My Appointments
          </h1>
          <p className="text-sm text-slate-600">
            Track your live queue position, reschedule, or review past visits.
          </p>
        </div>
        <Link
          href="/doctors"
          className={cn(
            buttonVariants({ size: "sm" }),
            "bg-teal-600 text-white hover:bg-teal-700"
          )}
        >
          Book new visit
        </Link>
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as FilterTab)}
      >
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <LoadingState rows={3} label="Loading appointments" />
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
          title={`No ${filter} appointments`}
          description={
            filter === "upcoming"
              ? "Find a specialist and reserve a slot to get started."
              : "Nothing recorded in this category yet."
          }
          action={
            filter === "upcoming" ? (
              <Link
                href="/doctors"
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "bg-teal-600 text-white hover:bg-teal-700"
                )}
              >
                Find a doctor
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {data.map((appt) => (
            <AppointmentCard key={appt.id} appointment={appt} />
          ))}
        </div>
      )}
    </div>
  );
}
