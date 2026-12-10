import { Suspense } from "react";
import { RegisterForm } from "@/features/auth/components/register-form";

export default function RegisterPage() {
  return (
    <div className="mx-auto flex max-w-6xl justify-center px-4 py-12 sm:px-6">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading registration form...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
