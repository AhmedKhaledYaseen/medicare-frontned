"use client";

import {
  Award,
  Building2,
  CalendarClock,
  GraduationCap,
  Languages,
  Star,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingDialog } from "@/features/booking/components/booking-dialog";
import type {
  DoctorProfileDto,
  DoctorScheduleDto,
  ReviewDto,
  SessionUser,
} from "@/lib/api/types";
import {
  formatClinicDateParam,
  formatDisplayDate,
  formatSlotTime,
} from "@/lib/format/dates";
import { DAY_LABELS } from "@/lib/format/labels";
import { formatMoney } from "@/lib/format/money";
import { cn } from "@/lib/utils";
import { useDoctorReviewsQuery } from "../api";
import { SlotPicker } from "./slot-picker";

export function DoctorProfileView({
  doctor,
  schedules,
  initialReviews,
  sessionUser,
  bookingAction,
}: {
  doctor: DoctorProfileDto;
  schedules: DoctorScheduleDto[];
  initialReviews: ReviewDto[];
  sessionUser: SessionUser | null;
  bookingAction?: (selectedDate: string, selectedSlot: string | null) => ReactNode;
}) {
  const [selectedDate, setSelectedDate] = useState(() =>
    formatClinicDateParam(new Date())
  );
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const { data: reviews } = useDoctorReviewsQuery(doctor.id, initialReviews);

  const initials = doctor.fullName
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-6">
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 border border-slate-200">
              {doctor.profileImageUrl ? (
                <AvatarImage
                  src={doctor.profileImageUrl}
                  alt={doctor.fullName}
                />
              ) : null}
              <AvatarFallback className="bg-teal-50 text-lg font-semibold text-teal-800">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">
                  {doctor.fullName}
                </h1>
                <Badge variant="secondary" className="gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {doctor.averageRating.toFixed(1)} ({doctor.totalReviews} reviews)
                </Badge>
              </div>
              <p className="text-base font-medium text-teal-700">
                {doctor.specialization}
                {doctor.subSpecialty ? ` · ${doctor.subSpecialty}` : ""}
              </p>
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-1">
                <span>{doctor.yearsOfExperience} yrs experience</span>
                {doctor.clinicName ? (
                  <span className="flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {doctor.clinicName}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-3 text-left sm:text-right shrink-0">
            <p className="text-xs uppercase tracking-wide text-teal-800">
              Consultation Fee
            </p>
            <p className="text-xl font-bold text-slate-900">
              {formatMoney(doctor.consultationFee)}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Choose Appointment Slot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <SlotPicker
                doctorId={doctor.id}
                selectedDate={selectedDate}
                selectedSlot={selectedSlot}
                onDateChange={(d) => {
                  setSelectedDate(d);
                  setSelectedSlot(null);
                }}
                onSelectSlot={setSelectedSlot}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="text-sm text-slate-600">
                  {selectedSlot ? (
                    <span>
                      Selected:{" "}
                      <strong className="text-slate-900">
                        {formatDisplayDate(selectedDate)} at{" "}
                        {formatSlotTime(selectedSlot)}
                      </strong>
                    </span>
                  ) : (
                    <span>Select a time slot above to book.</span>
                  )}
                </div>

                {bookingAction ? (
                  bookingAction(selectedDate, selectedSlot)
                ) : sessionUser?.role === "Patient" ? (
                  <BookingDialog
                    doctorId={doctor.id}
                    doctorName={doctor.fullName}
                    consultationFee={doctor.consultationFee}
                    selectedDate={selectedDate}
                    selectedSlot={selectedSlot}
                    onConflict={() => setSelectedSlot(null)}
                  />
                ) : (
                  <Link
                    href={`/login?next=${encodeURIComponent(`/doctors/${doctor.id}`)}`}
                    className={cn(
                      buttonVariants({ size: "default" }),
                      "bg-teal-600 text-white hover:bg-teal-700"
                    )}
                  >
                    Sign in as Patient to Book
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg">Patient Reviews</CardTitle>
            </CardHeader>
            <CardContent>
              {!reviews || reviews.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No patient reviews yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="space-y-1 not-last:border-b not-last:border-slate-100 not-last:pb-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">
                          {rev.patientName}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-medium text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      {rev.comment ? (
                        <p className="text-sm text-slate-700">{rev.comment}</p>
                      ) : null}
                      <p className="text-xs text-slate-400">
                        {formatDisplayDate(rev.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-lg">About &amp; Credentials</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-700">
              {doctor.bio ? <p>{doctor.bio}</p> : null}
              {doctor.degree || doctor.university ? (
                <div className="flex items-start gap-2">
                  <GraduationCap className="mt-0.5 h-4 w-4 text-teal-700 shrink-0" />
                  <span>
                    {[doctor.degree, doctor.university, doctor.graduationYear]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
              ) : null}
              {doctor.boardCertification ? (
                <div className="flex items-start gap-2">
                  <Award className="mt-0.5 h-4 w-4 text-teal-700 shrink-0" />
                  <span>{doctor.boardCertification}</span>
                </div>
              ) : null}
              {doctor.languages.length > 0 ? (
                <div className="flex items-start gap-2">
                  <Languages className="mt-0.5 h-4 w-4 text-teal-700 shrink-0" />
                  <span>{doctor.languages.join(", ")}</span>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CalendarClock className="h-4 w-4 text-teal-700" />
                Weekly Schedule
              </CardTitle>
            </CardHeader>
            <CardContent>
              {schedules.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No active weekly schedule listed.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {schedules.map((sched) => (
                    <li
                      key={sched.id}
                      className="flex items-center justify-between text-slate-700"
                    >
                      <span className="font-medium">
                        {DAY_LABELS[sched.dayOfWeek] ?? sched.dayName}
                      </span>
                      <span className="text-slate-600">
                        {formatSlotTime(sched.startTime)} –{" "}
                        {formatSlotTime(sched.endTime)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
