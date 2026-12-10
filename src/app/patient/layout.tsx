import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { readSessionFromCookies } from "@/lib/server/session";

export default async function PatientLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const user = readSessionFromCookies(cookieStore);

  if (!user) {
    redirect("/login?next=/patient");
  }
  if (user.role !== "Patient") {
    redirect(user.role === "Doctor" ? "/doctor" : "/");
  }

  return <AppShell user={user}>{children}</AppShell>;
}
