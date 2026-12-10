"use client";

import { Calendar, FileText, Heart, Search, Users } from "lucide-react";
import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LiveQueueTracker } from "@/features/queue/components/live-queue-tracker";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { usePatientAppointments } from "../api";
import { AppointmentCard } from "./appointment-card";

export function PatientDashboardView({ fullName }: { fullName: string }) {
  const { data, isLoading, isError, error, refetch } =
    usePatientAppointments("upcoming");

  const nextAppt = data?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Manage upcoming visits, live queue status, and medical records.
          </p>
        </div>
        <Link
          href="/doctors"
          className={cn(
            buttonVariants({ size: "default" }),
            "gap-2 bg-teal-600 text-white hover:bg-teal-700"
          )}
        >
          <Search className="h-4 w-4" />
          Book Appointment
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link href="/patient/appointments">
          <Card className="border-slate-200 bg-white hover:border-teal-300 transition-colors">
            <CardContent className="p-4 flex items-center gap-3">
              <Calendar className="h-5 w-5 text-teal-700" />
              <span className="text-sm font-medium text-slate-900">
                Appointments
              </span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/patient/records">
          <Card className="border-slate-200 bg-white hover:border-teal-300 transition-colors">
            <CardContent className="p-4 flex items-center gap-3">
              <FileText className="h-5 w-5 text-teal-700" />
              <span className="text-sm font-medium text-slate-900">
                Records
              </span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/patient/family">
          <Card className="border-slate-200 bg-white hover:border-teal-300 transition-colors">
            <CardContent className="p-4 flex items-center gap-3">
              <Users className="h-5 w-5 text-teal-700" />
              <span className="text-sm font-medium text-slate-900">
                Family
              </span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/patient/favorites">
          <Card className="border-slate-200 bg-white hover:border-teal-300 transition-colors">
            <CardContent className="p-4 flex items-center gap-3">
              <Heart className="h-5 w-5 text-teal-700" />
              <span className="text-sm font-medium text-slate-900">
                Favorites
              </span>
            </CardContent>
          </Card>
        </Link>
      </div>

      {isLoading ? (
        <LoadingState rows={2} label="Loading upcoming visit" />
      ) : isError ? (
        <ErrorState
          message={
            isApiError(error) ? error.message : "Could not load upcoming visits."
          }
          onRetry={() => refetch()}
        />
      ) : !nextAppt ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No upcoming appointments"
          description="Browse doctors and pick a time slot to book your next visit."
          action={
            <Link
              href="/doctors"
              className={cn(
                buttonVariants({ size: "sm" }),
                "bg-teal-600 text-white hover:bg-teal-700"
              )}
            >
              Find a doctor
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Next Upcoming Appointment
          </h2>
          <AppointmentCard appointment={nextAppt} />
          <LiveQueueTracker appointmentId={nextAppt.id} enabled />
        </div>
      )}
    </div>
  );
}
