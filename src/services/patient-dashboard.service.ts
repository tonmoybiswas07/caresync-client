import { ApiError } from "@/lib/api/errors";
import type { PatientAppointmentRecords } from "@/lib/patient-dashboard";
import { fetchAllMyAppointments } from "@/services/appointment.service";
import { getPublicDoctorById } from "@/services/doctor.service";
import type { PublicDoctorSummary } from "@/types/doctor";

const OBJECT_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;

async function getDoctorForAppointment(
  doctorId: string,
  signal?: AbortSignal,
): Promise<PublicDoctorSummary | null> {
  try {
    return await getPublicDoctorById(doctorId, signal);
  } catch (error) {
    // Aborted/canceled lookups must stop the whole dashboard load so stale
    // work is discarded by `useAsyncResource`.
    if (signal?.aborted) {
      throw error;
    }
    if (error instanceof ApiError && error.kind === "canceled") {
      throw error;
    }
    // The appointment list itself only exposes `doctorId`. Public doctor
    // details are unavailable when the doctor is no longer approved/active or
    // the lookup fails; the UI falls back honestly instead of failing the
    // whole dashboard (or inventing doctor data).
    return null;
  }
}

/**
 * Loads the authenticated patient's complete appointment set and resolves
 * public doctor summaries for the referenced `doctorId`s.
 *
 * - Appointments come from `GET /api/v1/appointments/me` (all pages).
 * - Doctor name/specialty/avatar/clinics come from the verified public
 *   `GET /api/v1/doctors/:id` endpoint (no auth token attached).
 * - Duplicate doctor lookups are collapsed into one request per doctor.
 */
export async function fetchPatientAppointmentRecords(
  signal?: AbortSignal,
): Promise<PatientAppointmentRecords> {
  const { appointments, total, complete } = await fetchAllMyAppointments(signal);

  const doctorIds = [
    ...new Set(
      appointments
        .map((appointment) => appointment.doctorId)
        .filter((doctorId) => OBJECT_ID_HEX_PATTERN.test(doctorId)),
    ),
  ];

  const doctorEntries = await Promise.all(
    doctorIds.map(async (doctorId) => {
      const doctor = await getDoctorForAppointment(doctorId, signal);
      return [doctorId, doctor] as const;
    }),
  );

  return {
    appointments,
    doctors: Object.fromEntries(doctorEntries),
    total,
    complete,
  };
}
