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
 * Request body accepted by `POST /api/v1/appointments`
 * (`validateBookAppointmentInput` in `appointment.validation.ts`).
 *
 * Only these keys are allowed; every other key is rejected with
 * `FIELD_NOT_ALLOWED`. Patient identity, doctor, clinic, date/time and fee are
 * derived server-side from the bearer token and the reserved slot.
 */
export interface BookAppointmentRequest {
  /** Slot ObjectId (24 hex characters). */
  slotId: string;
  /**
   * Optional; when sent it must equal the slot's own consultation mode
   * (`SLOT_MODE_MISMATCH` otherwise). The booking UI omits it so the backend
   * uses the slot's mode.
   */
  consultationMode?: AppointmentConsultationMode;
  /** Optional, trimmed; max 1000 characters. Blank is treated as `null`. */
  reasonForVisit?: string;
  /** Optional, trimmed; max 2000 characters. Blank is treated as `null`. */
  symptoms?: string;
}

/** `data` payload of `POST /api/v1/appointments` (HTTP 201). */
export interface BookAppointmentResponse {
  appointment: AppointmentRecord;
}

/** `data` payload of `GET /api/v1/appointments/:id` (HTTP 200). */
export interface GetAppointmentResponse {
  appointment: AppointmentRecord;
}

/**
 * Request body accepted by `PATCH /api/v1/appointments/:id/cancel`
 * (`validateCancelAppointmentInput` in `appointment.validation.ts`).
 *
 * Only `cancellationReason` is allowed (trimmed, max 1000 characters; blank is
 * treated as `null`). The status is never sent: the backend moves the
 * appointment to `cancelled` only when its current status allows it.
 */
export interface CancelAppointmentRequest {
  cancellationReason?: string;
}

/** `data` payload of `PATCH /api/v1/appointments/:id/cancel` (HTTP 200). */
export interface CancelAppointmentResponse {
  appointment: AppointmentRecord;
}

/**
 * Raw appointment record returned by the CareSync API
 * (`SafeAppointment` in `server/src/modules/appointment/appointment.service.ts`).
 *
 * Dates (`appointmentDate`, `completedAt`, `createdAt`, `updatedAt`) are
 * serialized as ISO strings. `doctorId` references a `doctorProfiles` document
 * and `clinicId` references a `clinics` document (or is `null`).
 */
export interface AppointmentRecord {
  id: string;
  patientId: string;
  doctorId: string;
  clinicId: string | null;
  slotId: string;
  /** Appointment date normalized to UTC midnight by the backend. */
  appointmentDate: string;
  /** Start time in 24-hour `HH:MM` format. */
  startTime: string;
  /** End time in 24-hour `HH:MM` format. */
  endTime: string;
  consultationMode: AppointmentConsultationMode;
  consultationFee: number;
  reasonForVisit: string | null;
  symptoms: string | null;
  status: AppointmentStatus;
  paymentStatus: AppointmentPaymentStatus;
  cancellationReason: string | null;
  cancelledBy: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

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
