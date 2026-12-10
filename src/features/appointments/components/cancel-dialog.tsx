"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  cancelAppointmentSchema,
  type CancelFormValues,
} from "@/features/booking/schemas";
import { isApiError } from "@/lib/api/errors";
import { useCancelAppointmentMutation } from "../api";

export function CancelAppointmentDialog({
  appointmentId,
}: {
  appointmentId: number;
}) {
  const [open, setOpen] = useState(false);
  const mutation = useCancelAppointmentMutation(appointmentId);

  const form = useForm<CancelFormValues>({
    resolver: zodResolver(cancelAppointmentSchema),
    defaultValues: { reason: "" },
  });

  function onSubmit(values: CancelFormValues) {
    mutation.mutate(
      { reason: values.reason },
      {
        onSuccess: () => {
          toast.success("Appointment cancelled");
          setOpen(false);
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Could not cancel appointment."
          );
        },
      }
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        Cancel Appointment
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
            <DialogDescription>
              Please provide a short reason for cancelling this visit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cancel-reason">Cancellation reason</Label>
              <Textarea
                id="cancel-reason"
                rows={3}
                placeholder="Schedule conflict"
                {...form.register("reason")}
              />
              {form.formState.errors.reason ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.reason.message}
                </p>
              ) : null}
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Keep appointment
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? "Cancelling..." : "Confirm Cancel"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
