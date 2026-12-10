import { z } from "zod";

export const medicationItemSchema = z.object({
  name: z.string().trim().min(1, "Medication name is required"),
  category: z.string().trim().min(1, "Category is required"),
  dosage: z.string().trim().min(1, "Dosage is required"),
  duration: z.string().trim().min(1, "Duration is required"),
});

export const completeConsultationSchema = z.object({
  diagnosis: z
    .string()
    .trim()
    .min(1, "Diagnosis is required")
    .max(500, "Diagnosis must be 500 characters or less"),
  medications: z.array(medicationItemSchema),
  instructions: z
    .string()
    .max(1000, "Instructions must be 1000 characters or less")
    .optional(),
});

export type CompleteConsultationFormValues = z.infer<
  typeof completeConsultationSchema
>;
