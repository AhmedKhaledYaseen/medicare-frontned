import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { readSessionFromCookies } from "@/lib/server/session";

export default async function DoctorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const user = readSessionFromCookies(cookieStore);

  if (!user) {
    redirect("/login?next=/doctor");
  }
  if (user.role !== "Doctor") {
    redirect(user.role === "Patient" ? "/patient" : "/");
  }

  return <AppShell user={user}>{children}</AppShell>;
}
