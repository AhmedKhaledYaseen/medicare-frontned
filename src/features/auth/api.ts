"use client";

import { useMutation } from "@tanstack/react-query";
import type {
  LoginDto,
  RegisterPatientDto,
  SessionUser,
} from "@/lib/api/types";
import { bffFetch } from "@/lib/client/http";

export function useLoginMutation() {
  return useMutation({
    mutationFn: (payload: LoginDto) =>
      bffFetch<{ user: SessionUser }>("/api/session/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useRegisterPatientMutation() {
  return useMutation({
    mutationFn: (payload: RegisterPatientDto) =>
      bffFetch<{ user: SessionUser }>("/api/session/register", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}

export function useDemoLoginMutation() {
  return useMutation({
    mutationFn: (role: "Patient" | "Doctor") =>
      bffFetch<{ user: SessionUser }>("/api/session/demo", {
        method: "POST",
        body: JSON.stringify({ role }),
      }),
  });
}
