/**
 * Appointment enums mirrored from the CareSync API.
 * Source of truth: `server/src/modules/appointment/appointment.schema.ts`.
 *
 * Keep these lists in sync with the backend; do not invent additional statuses.
 */

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_PAYMENT_STATUSES = ["unpaid", "paid", "refunded", "failed"] as const;

export type AppointmentPaymentStatus = (typeof APPOINTMENT_PAYMENT_STATUSES)[number];

export const APPOINTMENT_CONSULTATION_MODES = ["online", "in_person"] as const;

export type AppointmentConsultationMode = (typeof APPOINTMENT_CONSULTATION_MODES)[number];

export const DOCTOR_VERIFICATION_STATUSES = ["pending", "approved", "rejected"] as const;

export type DoctorVerificationStatus = (typeof DOCTOR_VERIFICATION_STATUSES)[number];

/**
 * Presentation-friendly appointment shape for `AppointmentCard`.
 * It mirrors the backend appointment fields but is intentionally decoupled
 * from the raw API document so components stay presentational.
 */
export interface AppointmentSummary {
  id: string;
  appointmentDate: string | Date;
  startTime: string;
  endTime: string;
  consultationMode: AppointmentConsultationMode;
  /** Optional so cards can preview missing fees gracefully; the API always returns a number. */
  consultationFee?: number | null;
  status: AppointmentStatus;
  paymentStatus?: AppointmentPaymentStatus;
  /** Doctor details (shown in patient and admin views). */
  doctorName?: string | null;
  doctorImage?: string | null;
  specialization?: string | null;
  /** Patient details (shown in operator and admin views). */
  patientName?: string | null;
  /** Optional clinic / location label. */
  clinicName?: string | null;
  reasonForVisit?: string | null;
}
