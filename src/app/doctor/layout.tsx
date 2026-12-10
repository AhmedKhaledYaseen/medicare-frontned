import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { readSessionFromHeadersOrCookies } from "@/lib/server/session";

export default async function DoctorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const user = readSessionFromHeadersOrCookies(headerStore, cookieStore);

  if (!user) {
    redirect("/login?next=/doctor");
  }
  if (user.role !== "Doctor") {
    redirect(user.role === "Patient" ? "/patient" : "/");
  }

  return <AppShell user={user}>{children}</AppShell>;
}
