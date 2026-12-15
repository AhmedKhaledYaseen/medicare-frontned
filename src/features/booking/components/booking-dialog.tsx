"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CalendarCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isApiError } from "@/lib/api/errors";
import { formatDisplayDate, formatSlotTime } from "@/lib/format/dates";
import { formatMoney } from "@/lib/format/money";
import { useBookingFamilyMembers, useCreateAppointmentMutation } from "../api";
import { createAppointmentSchema, type BookingFormValues } from "../schemas";

export function BookingDialog({
  doctorId,
  doctorName,
  consultationFee,
  selectedDate,
  selectedSlot,
  onConflict,
}: {
  doctorId: number;
  doctorName: string;
  consultationFee: number;
  selectedDate: string;
  selectedSlot: string | null;
  onConflict?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const familyQuery = useBookingFamilyMembers(open);
  const createMutation = useCreateAppointmentMutation(doctorId, selectedDate);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(createAppointmentSchema),
    defaultValues: { notes: "", familyMemberId: "" },
  });

  function onSubmit(values: BookingFormValues) {
    if (!selectedSlot) return;
    setServerError(null);
    const parsedFamilyId = values.familyMemberId
      ? Number.parseInt(values.familyMemberId, 10)
      : undefined;

    createMutation.mutate(
      {
        doctorId,
        appointmentDate: selectedDate,
        startTime: selectedSlot,
        notes: values.notes?.trim() || undefined,
        familyMemberId:
          parsedFamilyId && !Number.isNaN(parsedFamilyId)
            ? parsedFamilyId
            : undefined,
      },
      {
        onSuccess: (created) => {
          toast.success("Appointment booked!");
          setOpen(false);
          router.push(`/patient/appointments/${created.id}`);
        },
        onError: (err) => {
          if (isApiError(err) && err.status === 409) {
            onConflict?.();
          }
          setServerError(
            isApiError(err) ? err.message : "Could not book appointment."
          );
        },
      }
    );
  }

  return (
    <>
      <Button
        type="button"
        disabled={!selectedSlot}
        onClick={() => {
          setServerError(null);
          setOpen(true);
        }}
        className="gap-2 bg-teal-600 text-white hover:bg-teal-700"
      >
        <CalendarCheck className="h-4 w-4" />
        Book Appointment
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Confirm Appointment</DialogTitle>
            <DialogDescription>
              {doctorName} · {formatDisplayDate(selectedDate)} at{" "}
              {selectedSlot ? formatSlotTime(selectedSlot) : ""} ·{" "}
              {formatMoney(consultationFee)}
            </DialogDescription>
          </DialogHeader>

          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="booking-for">Booking for</Label>
              <select
                id="booking-for"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                {...form.register("familyMemberId")}
              >
                <option value="">Myself</option>
                {(familyQuery.data ?? []).map((member) => (
                  <option key={member.id} value={String(member.id)}>
                    {member.name} ({member.relation})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-notes">Notes / symptoms (optional)</Label>
              <Textarea
                id="booking-notes"
                rows={3}
                placeholder="Briefly describe your reason for the visit"
                {...form.register("notes")}
              />
              {form.formState.errors.notes ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.notes.message}
                </p>
              ) : null}
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || !selectedSlot}
                className="bg-teal-600 text-white hover:bg-teal-700"
              >
                {createMutation.isPending ? "Booking..." : "Confirm Booking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
