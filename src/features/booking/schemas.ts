import { z } from "zod";

export const createAppointmentSchema = z.object({
  notes: z
    .string()
    .max(500, "Notes must be 500 characters or less")
    .optional(),
  familyMemberId: z.string().optional(),
});

export type BookingFormValues = z.infer<typeof createAppointmentSchema>;

export const cancelAppointmentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Cancellation reason is required")
    .max(500, "Reason must be 500 characters or less"),
});

export type CancelFormValues = z.infer<typeof cancelAppointmentSchema>;
