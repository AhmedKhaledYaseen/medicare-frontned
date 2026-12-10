"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isApiError } from "@/lib/api/errors";
import { useRegisterPatientMutation } from "../api";
import {
  registerPatientSchema,
  sanitizeNextPath,
  type RegisterPatientFormValues,
} from "../schemas";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next");
  const registerMutation = useRegisterPatientMutation();
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const form = useForm<RegisterPatientFormValues>({
    resolver: zodResolver(registerPatientSchema),
    defaultValues: {
      name: "",
      phone: "",
      age: 25,
      email: "",
      gender: "",
      password: "",
      confirmPassword: "",
    },
  });

  function onSubmit(values: RegisterPatientFormValues) {
    setServerErrors([]);
    registerMutation.mutate(
      {
        name: values.name,
        phone: values.phone,
        age: values.age,
        email: values.email || undefined,
        gender: values.gender === "Male" || values.gender === "Female" ? values.gender : undefined,
        password: values.password,
        confirmPassword: values.confirmPassword,
      },
      {
        onSuccess: ({ user }) => {
          router.push(sanitizeNextPath(nextRaw, user.role));
          router.refresh();
        },
        onError: (err) => {
          if (isApiError(err)) {
            setServerErrors(
              err.errors.length > 0 ? err.errors : [err.message]
            );
          } else {
            setServerErrors(["Registration failed. Please try again."]);
          }
        },
      }
    );
  }

  return (
    <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">Create patient account</CardTitle>
        <CardDescription>
          Book clinic visits, manage family profiles, and view prescriptions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {serverErrors.length > 0 ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 space-y-1"
          >
            {serverErrors.map((msg, i) => (
              <div key={i} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        ) : null}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">Full name</Label>
            <Input
              id="reg-name"
              placeholder="Layla Ahmed"
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">Phone number</Label>
              <Input
                id="reg-phone"
                type="tel"
                placeholder="01012345678"
                {...form.register("phone")}
              />
              {form.formState.errors.phone ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-age">Age</Label>
              <Input
                id="reg-age"
                type="number"
                min={1}
                max={120}
                {...form.register("age", { valueAsNumber: true })}
              />
              {form.formState.errors.age ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.age.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email (optional)</Label>
              <Input
                id="reg-email"
                type="email"
                placeholder="layla@example.com"
                {...form.register("email")}
              />
              {form.formState.errors.email ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-gender">Gender (optional)</Label>
              <select
                id="reg-gender"
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                {...form.register("gender")}
              >
                <option value="">Prefer not to say</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password (min 8 chars)</Label>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm">Confirm password</Label>
            <Input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              {...form.register("confirmPassword")}
            />
            {form.formState.errors.confirmPassword ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={registerMutation.isPending}
            className="w-full bg-teal-600 text-white hover:bg-teal-700"
          >
            {registerMutation.isPending ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-teal-700 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
