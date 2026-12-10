import { format, isValid, parseISO } from "date-fns";

/**
 * Formats a clinic-local Date as YYYY-MM-DD without shifting through UTC.
 */
export function formatClinicDateParam(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Formats a backend TimeSpan string ("HH:mm:ss") as a 12-hour clinic time.
 */
export function formatSlotTime(hhmmss: string): string {
  const [rawHour = "0", rawMinute = "0"] = hhmmss.split(":");
  const hour24 = Number.parseInt(rawHour, 10);
  const minute = Number.parseInt(rawMinute, 10);
  if (Number.isNaN(hour24) || Number.isNaN(minute)) return hhmmss;

  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

/**
 * Formats an ISO date or YYYY-MM-DD string safely for display.
 */
export function formatDisplayDate(isoOrDate: string): string {
  if (!isoOrDate) return "";
  const datePart = isoOrDate.split("T")[0];
  const parsed = parseISO(datePart);
  if (isValid(parsed)) {
    return format(parsed, "MMM d, yyyy");
  }
  const fallback = new Date(isoOrDate);
  return isValid(fallback) ? format(fallback, "MMM d, yyyy") : isoOrDate;
}

export function formatDisplayDateTime(iso: string): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  return isValid(parsed) ? format(parsed, "MMM d, yyyy · h:mm a") : iso;
}

/**
 * Returns true if a slot ("HH:mm:ss") on the selected YYYY-MM-DD date is earlier than now.
 */
export function isPastSlotToday(
  dateStr: string,
  hhmmss: string,
  now: Date = new Date()
): boolean {
  if (dateStr !== formatClinicDateParam(now)) return false;
  const [h = "0", m = "0"] = hhmmss.split(":");
  const slotMinutes = Number.parseInt(h, 10) * 60 + Number.parseInt(m, 10);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return slotMinutes < nowMinutes;
}
