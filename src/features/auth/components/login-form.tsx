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
import { useLoginMutation } from "../api";
import {
  loginSchema,
  sanitizeNextPath,
  type LoginFormValues,
} from "../schemas";
import { DemoLoginButtons } from "./demo-login-buttons";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next");
  const loginMutation = useLoginMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "", password: "" },
  });

  function onSubmit(values: LoginFormValues) {
    setServerError(null);
    loginMutation.mutate(values, {
      onSuccess: ({ user }) => {
        const destination = sanitizeNextPath(nextRaw, user.role);
        router.push(destination);
        router.refresh();
      },
      onError: (err) => {
        if (isApiError(err)) {
          setServerError(err.message);
        } else {
          setServerError("Sign in failed. Please try again.");
        }
      },
    });
  }

  return (
    <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl">Sign in to Medicare</CardTitle>
        <CardDescription>
          Enter your phone number and password, or launch a one-click demo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-phone">Phone number</Label>
            <Input
              id="login-phone"
              type="tel"
              placeholder="01090000020"
              autoComplete="tel"
              {...form.register("phone")}
            />
            {form.formState.errors.phone ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.phone.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full bg-teal-600 text-white hover:bg-teal-700"
          >
            {loginMutation.isPending ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-500">Or try demo</span>
          </div>
        </div>

        <DemoLoginButtons layout="col" />

        <p className="text-center text-sm text-slate-600">
          New patient?{" "}
          <Link
            href="/register"
            className="font-medium text-teal-700 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
