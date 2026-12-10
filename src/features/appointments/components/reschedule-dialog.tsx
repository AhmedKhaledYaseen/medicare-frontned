"use client";

import { useState } from "react";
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
import { SlotPicker } from "@/features/doctors/components/slot-picker";
import { isApiError } from "@/lib/api/errors";
import { formatClinicDateParam } from "@/lib/format/dates";
import { useRescheduleAppointmentMutation } from "../api";

export function RescheduleAppointmentDialog({
  appointmentId,
  doctorId,
}: {
  appointmentId: number;
  doctorId: number;
}) {
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() =>
    formatClinicDateParam(new Date())
  );
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const mutation = useRescheduleAppointmentMutation(appointmentId, doctorId);

  function handleConfirm() {
    if (!selectedSlot) return;
    mutation.mutate(
      { appointmentDate: selectedDate, startTime: selectedSlot },
      {
        onSuccess: () => {
          toast.success("Appointment rescheduled");
          setOpen(false);
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Could not reschedule appointment."
          );
        },
      }
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        Reschedule
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Pick a new date and open time slot.
            </DialogDescription>
          </DialogHeader>

          <SlotPicker
            doctorId={doctorId}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            onDateChange={(d) => {
              setSelectedDate(d);
              setSelectedSlot(null);
            }}
            onSelectSlot={setSelectedSlot}
          />

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              disabled={!selectedSlot || mutation.isPending}
              onClick={handleConfirm}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {mutation.isPending ? "Saving..." : "Confirm New Slot"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
