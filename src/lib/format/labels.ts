import type {
  AppointmentStatus,
  DayOfWeek,
  Gender,
  PaymentMethod,
  PaymentStatus,
  QueueStatus,
  RefundStatus,
  RelationType,
} from "@/lib/api/types";

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  Pending: "Pending",
  Confirmed: "Confirmed",
  InProgress: "In Progress",
  Completed: "Completed",
  Cancelled: "Cancelled",
  NoShow: "No Show",
};

export const QUEUE_STATUS_LABELS: Record<QueueStatus, string> = {
  Waiting: "Waiting",
  InConsultation: "In Consultation",
  Completed: "Completed",
  Refunded: "Refunded",
};

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  None: "None",
  Pending: "Refund Pending",
  Processed: "Refund Processed",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  Cash: "Cash at Clinic",
  Online: "Online Payment",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  Pending: "Payment Pending",
  Paid: "Paid",
  Refunded: "Refunded",
};

export const RELATION_LABELS: Record<RelationType, string> = {
  Parent: "Parent",
  Child: "Child",
  Spouse: "Spouse",
  Sibling: "Sibling",
  Other: "Other",
};

export const GENDER_LABELS: Record<Gender, string> = {
  Male: "Male",
  Female: "Female",
};

export const DAY_LABELS: Record<DayOfWeek, string> = {
  Sunday: "Sun",
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
};
