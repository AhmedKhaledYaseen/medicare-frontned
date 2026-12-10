import { describe, expect, test } from "vitest";
import type { AppointmentStatus, QueueStatus } from "@/lib/api/types";
import { APPOINTMENT_STATUS_LABELS, QUEUE_STATUS_LABELS } from "../labels";

describe("enum label maps", () => {
  test("enum label maps cover every backend AppointmentStatus and QueueStatus string", () => {
    const appointmentStatuses: AppointmentStatus[] = [
      "Pending",
      "Confirmed",
      "InProgress",
      "Completed",
      "Cancelled",
      "NoShow",
    ];
    for (const status of appointmentStatuses) {
      expect(APPOINTMENT_STATUS_LABELS[status]).toBeTruthy();
    }

    const queueStatuses: QueueStatus[] = [
      "Waiting",
      "InConsultation",
      "Completed",
      "Refunded",
    ];
    for (const status of queueStatuses) {
      expect(QUEUE_STATUS_LABELS[status]).toBeTruthy();
    }
  });
});
