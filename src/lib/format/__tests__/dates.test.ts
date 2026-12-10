import { describe, expect, test } from "vitest";
import {
  formatClinicDateParam,
  formatDisplayDate,
  formatSlotTime,
} from "../dates";

describe("date and time formatters", () => {
  test("formatClinicDateParam preserves local calendar date near UTC midnight", () => {
    const lateNightLocal = new Date(2026, 11, 10, 23, 45, 0);
    expect(formatClinicDateParam(lateNightLocal)).toBe("2026-12-10");
  });

  test("formatSlotTime formats HH:mm:ss to 12-hour clinic display", () => {
    expect(formatSlotTime("14:20:00")).toBe("2:20 PM");
    expect(formatSlotTime("09:00:00")).toBe("9:00 AM");
    expect(formatSlotTime("00:05:00")).toBe("12:05 AM");
    expect(formatSlotTime("12:00:00")).toBe("12:00 PM");
  });

  test("formatDisplayDate renders readable date from ISO string", () => {
    expect(formatDisplayDate("2026-12-10T00:00:00")).toContain("Dec 10, 2026");
  });
});
