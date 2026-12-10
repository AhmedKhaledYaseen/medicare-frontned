"use client";

import { Stethoscope } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { SessionUser } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function NavBar({ user }: { user: SessionUser | null }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const portalHref =
    user?.role === "Doctor"
      ? "/doctor"
      : user?.role === "Patient"
        ? "/patient"
        : "/";

  async function handleLogout() {
    setSigningOut(true);
    await fetch("/api/session/logout", { method: "POST" }).catch(
      () => undefined
    );
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
              <Stethoscope className="h-4 w-4" />
            </span>
            <span className="text-lg tracking-tight">Medicare</span>
          </Link>
          <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 sm:flex">
            <Link href="/doctors" className="hover:text-teal-700">
              Find Doctors
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                href={portalHref}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {user.role === "Doctor" ? "Doctor Portal" : "Patient Portal"}
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={signingOut}
                onClick={handleLogout}
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "bg-teal-600 text-white hover:bg-teal-700"
                )}
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
