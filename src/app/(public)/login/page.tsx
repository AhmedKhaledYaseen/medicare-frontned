import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-6xl justify-center px-4 py-12 sm:px-6">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading sign-in form...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
