import type {
  AppointmentConsultationMode,
  AppointmentPaymentStatus,
  AppointmentStatus,
  DoctorVerificationStatus,
} from "@/types/appointment";
import type { StatusTone } from "@/types/ui";

export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

/** Display metadata for the backend `APPOINTMENT_STATUSES` enum. */
export const APPOINTMENT_STATUS_META: Record<AppointmentStatus, StatusMeta> = {
  pending: { label: "Pending", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "info" },
  in_progress: { label: "In progress", tone: "primary" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

/** Display metadata for the backend `APPOINTMENT_PAYMENT_STATUSES` enum. */
export const APPOINTMENT_PAYMENT_STATUS_META: Record<AppointmentPaymentStatus, StatusMeta> = {
  unpaid: { label: "Unpaid", tone: "neutral" },
  paid: { label: "Paid", tone: "success" },
  refunded: { label: "Refunded", tone: "info" },
  failed: { label: "Failed", tone: "danger" },
};

/** Display metadata for the backend `DOCTOR_VERIFICATION_STATUSES` enum. */
export const DOCTOR_VERIFICATION_STATUS_META: Record<DoctorVerificationStatus, StatusMeta> = {
  pending: { label: "Pending review", tone: "warning" },
  approved: { label: "Verified", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
};

export const CONSULTATION_MODE_LABELS: Record<AppointmentConsultationMode, string> = {
  online: "Online consultation",
  in_person: "In-person visit",
};

export const CONSULTATION_MODE_SHORT_LABELS: Record<AppointmentConsultationMode, string> = {
  online: "Online",
  in_person: "In person",
};
