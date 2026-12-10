import { z } from "zod";

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Select 1 to 5 stars").max(5),
  comment: z
    .string()
    .max(1000, "Comment must be 1000 characters or less")
    .optional(),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
