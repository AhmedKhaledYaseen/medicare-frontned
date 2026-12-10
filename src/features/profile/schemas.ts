import { z } from "zod";

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100),
  phoneNumber: z.string().trim().min(1, "Phone number is required").max(20),
  email: z.string().trim().email("Invalid email").max(100).optional().or(z.literal("")),
  gender: z.enum(["Male", "Female"]).optional().or(z.literal("")),
  age: z
    .number({ message: "Enter a valid age" })
    .int("Age must be a whole number")
    .min(1, "Age must be at least 1")
    .max(120, "Age must be 120 or less")
    .optional()
    .or(z.nan()),
  dateOfBirth: z.string().optional(),
  address: z.string().max(200, "Address must be 200 characters or less").optional(),
  bloodType: z.string().max(50, "Blood type must be 50 characters or less").optional(),
  allergies: z.string().max(200, "Allergies must be 200 characters or less").optional(),
  chronicDiseases: z
    .string()
    .max(200, "Chronic conditions must be 200 characters or less")
    .optional(),
  profileImageUrl: z.string().max(500).optional(),
});

export type PatientProfileFormValues = z.infer<typeof patientProfileSchema>;

export const doctorProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100),
  phoneNumber: z.string().trim().min(1, "Phone number is required").max(20),
  email: z.string().trim().email("Invalid email").max(100).optional().or(z.literal("")),
  specialization: z.string().trim().min(1, "Specialization is required").max(100),
  subSpecialty: z.string().max(100).optional(),
  yearsOfExperience: z
    .number({ message: "Years of experience is required" })
    .int("Years of experience must be a whole number")
    .min(0, "Years of experience must be 0 or more")
    .max(80, "Years of experience must be 80 or less"),
  consultationFee: z
    .number({ message: "Consultation fee is required" })
    .min(0, "Consultation fee must be 0 or more"),
  bio: z.string().max(1000, "Bio must be 1000 characters or less").optional(),
  degree: z.string().max(100).optional(),
  university: z.string().max(100).optional(),
  boardCertification: z.string().max(200).optional(),
  languagesText: z.string().optional(),
  isAvailable: z.boolean(),
  profileImageUrl: z.string().max(500).optional(),
});

export type DoctorProfileFormValues = z.infer<typeof doctorProfileSchema>;
