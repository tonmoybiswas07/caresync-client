import type { AppointmentConsultationMode } from "@/types/appointment";

/**
 * Public slot shapes mirrored from the CareSync API.
 * Source of truth: `server/src/modules/slot/slot.service.ts` (`SafeSlot`),
 * `server/src/modules/slot/slot.schema.ts` (`SLOT_STATUSES`,
 * `SLOT_CONSULTATION_MODES`).
 *
 * Slots are always tied to a doctor profile id (`doctorProfiles._id`), not the
 * owning user id, and are only exposed publicly while their status is
 * `"available"` for an approved, active doctor.
 */

export const PUBLIC_SLOT_STATUSES = ["available", "booked", "blocked"] as const;

export type PublicSlotStatus = (typeof PUBLIC_SLOT_STATUSES)[number];

export interface PublicDoctorSlot {
  id: string;
  /** Doctor profile id (`doctorProfiles._id`). */
  doctorId: string;
  /** Clinic id, or `null` when the slot is not tied to a specific clinic. */
  clinicId: string | null;
  /** Slot calendar date as an ISO timestamp; the backend stores UTC midnight. */
  date: string;
  /** Start time in 24-hour `HH:MM` format. */
  startTime: string;
  /** End time in 24-hour `HH:MM` format. */
  endTime: string;
  consultationFee: number;
  consultationMode: AppointmentConsultationMode;
  status: PublicSlotStatus;
  createdAt: string;
  updatedAt: string;
}
