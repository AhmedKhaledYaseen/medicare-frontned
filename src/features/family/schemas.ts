import { z } from "zod";

export const createFamilyMemberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be 100 characters or less"),
  relation: z.enum(["Parent", "Child", "Spouse", "Sibling", "Other"]),
  age: z
    .number({ message: "Age is required" })
    .int()
    .min(0, "Age must be 0 or higher")
    .max(120, "Age must be 120 or less"),
  gender: z.enum(["Male", "Female"]),
  bloodType: z.string().max(50).optional(),
  allergies: z.string().max(200).optional(),
  chronicDiseases: z.string().max(200).optional(),
});

export type CreateFamilyMemberFormValues = z.infer<
  typeof createFamilyMemberSchema
>;
