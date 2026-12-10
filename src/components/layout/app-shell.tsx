"use client";

import {
  Activity,
  Calendar,
  FileText,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Stethoscope,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { SessionUser } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { NotificationsBell } from "./notifications-bell";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

const PATIENT_NAV: NavItem[] = [
  { href: "/patient", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/doctors", label: "Find Doctors", icon: <Search className="h-4 w-4" /> },
  { href: "/patient/appointments", label: "Appointments", icon: <Calendar className="h-4 w-4" /> },
  { href: "/patient/records", label: "Medical Records", icon: <FileText className="h-4 w-4" /> },
  { href: "/patient/family", label: "Family Members", icon: <Users className="h-4 w-4" /> },
  { href: "/patient/favorites", label: "Favorites", icon: <Heart className="h-4 w-4" /> },
  { href: "/patient/profile", label: "Profile", icon: <User className="h-4 w-4" /> },
];

const DOCTOR_NAV: NavItem[] = [
  { href: "/doctor", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/doctor/queue", label: "Live Queue", icon: <Activity className="h-4 w-4" /> },
  { href: "/doctor/appointments", label: "Appointments", icon: <Calendar className="h-4 w-4" /> },
  { href: "/doctor/profile", label: "Profile & QR", icon: <User className="h-4 w-4" /> },
];

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const isRoot = item.href === "/patient" || item.href === "/doctor";
        const active = isRoot
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-teal-50 text-teal-800"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const items = user.role === "Doctor" ? DOCTOR_NAV : PATIENT_NAV;

  async function handleLogout() {
    setSigningOut(true);
    await fetch("/api/session/logout", { method: "POST" }).catch(
      () => undefined
    );
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="lg:hidden"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-4">
                <SheetHeader className="mb-4 text-left">
                  <SheetTitle className="flex items-center gap-2 text-base">
                    <Stethoscope className="h-4 w-4 text-teal-600" />
                    Medicare
                  </SheetTitle>
                </SheetHeader>
                <NavLinks
                  items={items}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </SheetContent>
            </Sheet>

            <Link
              href={user.role === "Doctor" ? "/doctor" : "/patient"}
              className="flex items-center gap-2 font-semibold text-slate-900"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Stethoscope className="h-4 w-4" />
              </span>
              <span className="tracking-tight">Medicare</span>
            </Link>
            <Badge variant="secondary" className="hidden sm:inline-flex">
              {user.role}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <NotificationsBell role={user.role} />
            <span className="hidden text-sm font-medium text-slate-700 sm:inline">
              {user.fullName}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={signingOut}
              onClick={handleLogout}
              className="gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-22 rounded-xl border border-slate-200 bg-white p-3">
            <NavLinks items={items} pathname={pathname} />
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
