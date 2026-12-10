"use client";

import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Users,
} from "lucide-react";
import Link from "next/link";
import { ErrorState, LoadingState } from "@/components/feedback/page-states";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { formatMoney } from "@/lib/format/money";
import { cn } from "@/lib/utils";
import { useDoctorDashboard } from "../api";

export function DashboardStats({ fullName }: { fullName: string }) {
  const { data, isLoading, isError, error, refetch } = useDoctorDashboard();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {fullName}
          </h1>
          <p className="text-sm text-slate-600">
            Today&apos;s clinic overview and active patient queue.
          </p>
        </div>
        <Link
          href="/doctor/queue"
          className={cn(
            buttonVariants({ size: "default" }),
            "gap-2 bg-teal-600 text-white hover:bg-teal-700"
          )}
        >
          <Activity className="h-4 w-4" />
          Open Live Queue
        </Link>
      </div>

      {isLoading ? (
        <LoadingState rows={2} label="Loading doctor dashboard" />
      ) : isError ? (
        <ErrorState
          message={
            isApiError(error) ? error.message : "Could not load dashboard."
          }
          onRetry={() => refetch()}
        />
      ) : data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="border-slate-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Today&apos;s Appointments
              </CardTitle>
              <Calendar className="h-4 w-4 text-teal-700" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-slate-900">
                {data.totalAppointments}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {data.onlineCount} online · {data.walkInsCount} walk-in
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Waiting in Queue
              </CardTitle>
              <Clock className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-slate-900">
                {data.waitingCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {data.withDoctorCount} currently in consultation
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Completed Today
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-slate-900">
                {data.completedCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {data.newPatientsCount} new · {data.followUpsCount} follow-ups
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white sm:col-span-2 lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Today&apos;s Earnings
              </CardTitle>
              <DollarSign className="h-4 w-4 text-teal-700" />
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <p className="text-2xl font-bold text-slate-900">
                {formatMoney(data.todayEarnings)}
              </p>
              <Link
                href="/doctor/appointments"
                className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline"
              >
                <Users className="h-4 w-4" />
                View all appointments
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
