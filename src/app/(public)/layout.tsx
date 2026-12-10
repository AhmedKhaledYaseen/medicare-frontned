import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { NavBar } from "@/components/layout/nav-bar";
import { readSessionFromCookies } from "@/lib/server/session";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const user = readSessionFromCookies(cookieStore);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <NavBar user={user} />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        Medicare Web · Next.js BFF + ASP.NET Core 8 Portfolio Demo
      </footer>
    </div>
  );
}
