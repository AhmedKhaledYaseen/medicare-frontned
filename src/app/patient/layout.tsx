import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { readSessionFromHeadersOrCookies } from "@/lib/server/session";

export default async function PatientLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const user = readSessionFromHeadersOrCookies(headerStore, cookieStore);

  if (!user) {
    redirect("/login?next=/patient");
  }
  if (user.role !== "Patient") {
    redirect(user.role === "Doctor" ? "/doctor" : "/");
  }

  return <AppShell user={user}>{children}</AppShell>;
}
