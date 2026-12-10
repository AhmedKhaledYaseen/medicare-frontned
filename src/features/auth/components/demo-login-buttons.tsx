"use client";

import { Stethoscope, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isApiError } from "@/lib/api/errors";
import { useDemoLoginMutation } from "../api";
import { defaultHomeForRole } from "../schemas";

export function DemoLoginButtons({
  layout = "row",
}: {
  layout?: "row" | "col";
}) {
  const router = useRouter();
  const demoLogin = useDemoLoginMutation();
  const [activeRole, setActiveRole] = useState<"Patient" | "Doctor" | null>(
    null
  );

  function handleDemo(role: "Patient" | "Doctor") {
    setActiveRole(role);
    demoLogin.mutate(role, {
      onSuccess: ({ user }) => {
        toast.success(`Signed in as demo ${user.role}: ${user.fullName}`);
        router.push(defaultHomeForRole(user.role));
        router.refresh();
      },
      onError: (err) => {
        setActiveRole(null);
        toast.error(
          isApiError(err) ? err.message : "Could not start demo session."
        );
      },
    });
  }

  return (
    <div
      className={
        layout === "col"
          ? "flex flex-col gap-2.5"
          : "flex flex-col gap-3 sm:flex-row sm:items-center"
      }
    >
      <Button
        type="button"
        size="lg"
        disabled={demoLogin.isPending}
        onClick={() => handleDemo("Patient")}
        className="gap-2 bg-teal-600 text-white hover:bg-teal-700"
      >
        <User className="h-4 w-4" />
        {activeRole === "Patient" && demoLogin.isPending
          ? "Signing in as Patient..."
          : "Try as Patient"}
      </Button>
      <Button
        type="button"
        size="lg"
        variant="outline"
        disabled={demoLogin.isPending}
        onClick={() => handleDemo("Doctor")}
        className="gap-2 border-teal-200 bg-white text-teal-800 hover:bg-teal-50"
      >
        <Stethoscope className="h-4 w-4" />
        {activeRole === "Doctor" && demoLogin.isPending
          ? "Signing in as Doctor..."
          : "Try as Doctor"}
      </Button>
    </div>
  );
}
