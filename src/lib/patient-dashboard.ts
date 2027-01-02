import type {
  AppointmentRecord,
  AppointmentStatus,
  AppointmentSummary,
} from "@/types/appointment";
import type { PublicDoctorSummary } from "@/types/doctor";

/**
 * Backend appointment statuses treated as "upcoming" on the patient dashboard.
 *
 * The backend does not expire appointments automatically: `pending`,
 * `confirmed` and `in_progress` are the active statuses (see
 * `APPOINTMENT_ACTIVE_STATUSES` in `server/src/modules/appointment/appointment.schema.ts`).
 * `completed` and `cancelled` are terminal. Mapping these three active statuses
 * to "Upcoming" keeps the four dashboard statistics consistent with the actual
 * backend statuses and additive (`total = upcoming + completed + cancelled`).
 */
export const UPCOMING_APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "in_progress",
] as const satisfies readonly AppointmentStatus[];

const UPCOMING_STATUS_SET: ReadonlySet<AppointmentStatus> = new Set(
  UPCOMING_APPOINTMENT_STATUSES,
);

/** Maximum number of records shown in the Recent Appointments section. */
export const RECENT_APPOINTMENTS_LIMIT = 5;

/**
 * An appointment joined with the public doctor information resolved from
 * `GET /api/v1/doctors/:id` (the appointment payload itself only carries ids).
 * `doctor` is `null` when the doctor is no longer publicly visible or the
 * lookup failed; the UI shows an honest fallback rather than invented data.
 */
export interface PatientAppointmentView {
  appointment: AppointmentRecord;
  doctor: PublicDoctorSummary | null;
  clinicName: string | null;
}

export interface AppointmentStats {
  /** `null` when the complete appointment set could not be verified. */
  total: number | null;
  upcoming: number | null;
  completed: number | null;
  cancelled: number | null;
}

export interface PatientDashboardData {
  stats: AppointmentStats;
  upcoming: PatientAppointmentView[];
  recent: PatientAppointmentView[];
  /** True when every page of the patient's appointments was loaded and verified. */
  complete: boolean;
}

/** Raw pieces returned by the dashboard service before presentation mapping. */
export interface PatientAppointmentRecords {
  appointments: AppointmentRecord[];
  doctors: Record<string, PublicDoctorSummary | null>;
  total: number;
  complete: boolean;
}

export function isUpcomingStatus(status: AppointmentStatus): boolean {
  return UPCOMING_STATUS_SET.has(status);
}

function resolveClinicName(
  appointment: AppointmentRecord,
  doctor: PublicDoctorSummary | null,
): string | null {
  if (!appointment.clinicId || !doctor) {
    return null;
  }
  const clinic = doctor.clinics.find((item) => item.id === appointment.clinicId);
  return clinic ? clinic.name : null;
}

export function toPatientAppointmentView(
  appointment: AppointmentRecord,
  doctor: PublicDoctorSummary | null,
): PatientAppointmentView {
  return {
    appointment,
    doctor,
    clinicName: resolveClinicName(appointment, doctor),
  };
}

function toTimestamp(value: string): number {
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

/** Chronological order shared by the dashboard and the My Appointments page. */
export function comparePatientAppointmentViewsAscending(
  left: PatientAppointmentView,
  right: PatientAppointmentView,
): number {
  const dateDiff =
    toTimestamp(left.appointment.appointmentDate) -
    toTimestamp(right.appointment.appointmentDate);
  if (dateDiff !== 0) {
    return dateDiff;
  }
  const startDiff = left.appointment.startTime.localeCompare(right.appointment.startTime);
  if (startDiff !== 0) {
    return startDiff;
  }
  const createdDiff =
    toTimestamp(left.appointment.createdAt) - toTimestamp(right.appointment.createdAt);
  if (createdDiff !== 0) {
    return createdDiff;
  }
  return left.appointment.id.localeCompare(right.appointment.id);
}

function compareByDateTimeDescending(
  left: PatientAppointmentView,
  right: PatientAppointmentView,
): number {
  const dateDiff =
    toTimestamp(right.appointment.appointmentDate) -
    toTimestamp(left.appointment.appointmentDate);
  if (dateDiff !== 0) {
    return dateDiff;
  }
  const startDiff = right.appointment.startTime.localeCompare(left.appointment.startTime);
  if (startDiff !== 0) {
    return startDiff;
  }
  const createdDiff =
    toTimestamp(right.appointment.createdAt) - toTimestamp(left.appointment.createdAt);
  if (createdDiff !== 0) {
    return createdDiff;
  }
  return left.appointment.id.localeCompare(right.appointment.id);
}

/**
 * Calculates dashboard statistics from the complete appointment sweep.
 *
 * When the full data set could not be verified (`complete === false`) every
 * statistic is `null` so the UI shows an unavailable state instead of a
 * misleading partial count.
 */
export function calculateAppointmentStats(
  appointments: readonly AppointmentRecord[],
  total: number,
  complete: boolean,
): AppointmentStats {
  if (!complete) {
    return { total: null, upcoming: null, completed: null, cancelled: null };
  }

  let upcoming = 0;
  let completed = 0;
  let cancelled = 0;

  for (const appointment of appointments) {
    if (UPCOMING_STATUS_SET.has(appointment.status)) {
      upcoming += 1;
    } else if (appointment.status === "completed") {
      completed += 1;
    } else if (appointment.status === "cancelled") {
      cancelled += 1;
    }
  }

  return { total, upcoming, completed, cancelled };
}

/** Maps a joined appointment onto the presentational `AppointmentCard` shape. */
export function toAppointmentSummary(view: PatientAppointmentView): AppointmentSummary {
  const { appointment, doctor, clinicName } = view;

  return {
    id: appointment.id,
    appointmentDate: appointment.appointmentDate,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    consultationMode: appointment.consultationMode,
    consultationFee: appointment.consultationFee,
    status: appointment.status,
    paymentStatus: appointment.paymentStatus,
    doctorName: doctor?.name ?? "Doctor details unavailable",
    doctorImage: doctor?.profileImage ?? null,
    specialization: doctor?.specialization ?? null,
    clinicName,
    reasonForVisit: appointment.reasonForVisit,
  };
}

export function buildPatientDashboardData(
  records: PatientAppointmentRecords,
): PatientDashboardData {
  const views = records.appointments.map((appointment) =>
    toPatientAppointmentView(appointment, records.doctors[appointment.doctorId] ?? null),
  );

  const upcoming = views
    .filter((view) => isUpcomingStatus(view.appointment.status))
    .sort(comparePatientAppointmentViewsAscending);

  const recent = [...views]
    .sort(compareByDateTimeDescending)
    .slice(0, RECENT_APPOINTMENTS_LIMIT);

  return {
    stats: calculateAppointmentStats(records.appointments, records.total, records.complete),
    upcoming,
    recent,
    complete: records.complete,
  };
}
