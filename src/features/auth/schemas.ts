import { z } from "zod";
import type { UserRole } from "@/lib/api/types";

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(20, "Phone number must be 20 characters or less"),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerPatientSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Full name is required")
      .max(100, "Name must be 100 characters or less"),
    phone: z
      .string()
      .trim()
      .min(1, "Phone number is required")
      .max(20, "Phone number must be 20 characters or less"),
    age: z
      .number({ message: "Age is required" })
      .int("Age must be a whole number")
      .min(1, "Age must be at least 1")
      .max(120, "Age must be 120 or less"),
    email: z
      .string()
      .trim()
      .email("Invalid email format")
      .max(100)
      .optional()
      .or(z.literal("")),
    gender: z.enum(["Male", "Female"]).optional().or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Password confirmation is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterPatientFormValues = z.infer<typeof registerPatientSchema>;

export function defaultHomeForRole(role: UserRole): string {
  if (role === "Doctor") return "/doctor";
  if (role === "Patient") return "/patient";
  return "/";
}

export function sanitizeNextPath(
  raw: string | null | undefined,
  role: UserRole
): string {
  const fallback = defaultHomeForRole(role);
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }
  const pathname = trimmed.split("?")[0];
  if (
    (pathname === "/doctor" || pathname.startsWith("/doctor/")) &&
    role !== "Doctor"
  ) {
    return fallback;
  }
  if (
    (pathname === "/patient" || pathname.startsWith("/patient/")) &&
    role !== "Patient"
  ) {
    return fallback;
  }
  if (pathname === "/login" || pathname === "/register") {
    return fallback;
  }
  return trimmed;
}
