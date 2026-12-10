import { z } from "zod";

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100),
  phoneNumber: z.string().trim().min(1, "Phone number is required").max(20),
  email: z.string().trim().email("Invalid email").max(100).optional().or(z.literal("")),
  gender: z.enum(["Male", "Female"]).optional().or(z.literal("")),
  age: z.number().int().min(1).max(120).optional().or(z.nan()),
  dateOfBirth: z.string().optional(),
  address: z.string().max(200).optional(),
  bloodType: z.string().max(50).optional(),
  allergies: z.string().max(200).optional(),
  chronicDiseases: z.string().max(200).optional(),
  profileImageUrl: z.string().max(500).optional(),
});

export type PatientProfileFormValues = z.infer<typeof patientProfileSchema>;

export const doctorProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100),
  phoneNumber: z.string().trim().min(1, "Phone is required").max(20),
  email: z.string().trim().email("Invalid email").max(100).optional().or(z.literal("")),
  specialization: z.string().trim().min(1, "Specialization is required").max(100),
  subSpecialty: z.string().max(100).optional(),
  yearsOfExperience: z.number().int().min(0).max(80),
  consultationFee: z.number().min(0),
  bio: z.string().max(1000).optional(),
  degree: z.string().max(100).optional(),
  university: z.string().max(100).optional(),
  boardCertification: z.string().max(200).optional(),
  languagesText: z.string().optional(),
  isAvailable: z.boolean(),
  profileImageUrl: z.string().max(500).optional(),
});

export type DoctorProfileFormValues = z.infer<typeof doctorProfileSchema>;
