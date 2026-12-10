"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import type { UserRole } from "@/lib/api/types";
import { useUnreadCount } from "@/features/notifications/api";

export function NotificationsBell({ role }: { role: UserRole }) {
  const { data } = useUnreadCount(true);
  const unreadCount = data?.unreadCount ?? 0;
  const href =
    role === "Doctor" ? "/doctor/notifications" : "/patient/notifications";

  return (
    <Link
      href={href}
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 ? (
        <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1 text-[11px] font-semibold text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}
