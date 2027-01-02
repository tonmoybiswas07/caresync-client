import { ApiError } from "@/lib/api/errors";
import {
  ACTIVE_APPOINTMENT_SWEEP_MAX_PAGES,
  ACTIVE_APPOINTMENT_SWEEP_PAGE_SIZE,
  APPOINTMENT_HISTORY_PAGE_SIZE,
  isValidAppointmentId,
  sortPatientAppointmentViewsAscending,
  type AppointmentHistoryMeta,
} from "@/lib/patient-appointments";
import {
  toPatientAppointmentView,
  UPCOMING_APPOINTMENT_STATUSES,
  type PatientAppointmentView,
} from "@/lib/patient-dashboard";
import {
  getAppointmentById,
  listMyAppointments,
  PATIENT_APPOINTMENT_LIMITS,
} from "@/services/appointment.service";
import { getPublicDoctorById } from "@/services/doctor.service";
import type { AppointmentRecord, AppointmentStatus } from "@/types/appointment";
import type { PublicDoctorSummary } from "@/types/doctor";

const OBJECT_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;

/**
 * Resolves public doctor summaries for appointment records.
 *
 * The appointment payload only carries `doctorId`; doctor name, specialty,
 * avatar and clinics come from the verified public `GET /api/v1/doctors/:id`
 * endpoint (`skipAuth: true`). A page-session resolver collapses duplicate
 * lookups (including in-flight ones shared by the upcoming and history
 * sections) and caches successes. Failures are **not** cached, so a retry can
 * re-attempt them; they resolve to `null` so one unavailable doctor never
 * fails the whole page.
 */
export interface PublicDoctorResolver {
  resolve(doctorId: string): Promise<PublicDoctorSummary | null>;
}

export function createPublicDoctorResolver(): PublicDoctorResolver {
  const cache = new Map<string, PublicDoctorSummary>();
  const inFlight = new Map<string, Promise<PublicDoctorSummary | null>>();

  return {
    resolve(doctorId) {
      if (!OBJECT_ID_HEX_PATTERN.test(doctorId)) {
        return Promise.resolve(null);
      }

      const cached = cache.get(doctorId);
      if (cached) {
        return Promise.resolve(cached);
      }

      const pending = inFlight.get(doctorId);
      if (pending) {
        return pending;
      }

      const request = getPublicDoctorById(doctorId)
        .then((doctor): PublicDoctorSummary | null => {
          cache.set(doctorId, doctor);
          return doctor;
        })
        .catch((): PublicDoctorSummary | null => null)
        .finally(() => {
          inFlight.delete(doctorId);
        });

      inFlight.set(doctorId, request);
      return request;
    },
  };
}

async function resolveAppointmentViews(
  records: readonly AppointmentRecord[],
  resolver: PublicDoctorResolver,
): Promise<PatientAppointmentView[]> {
  const uniqueDoctorIds = [...new Set(records.map((record) => record.doctorId))];
  const entries = await Promise.all(
    uniqueDoctorIds.map(async (doctorId) => {
      const doctor = await resolver.resolve(doctorId);
      return [doctorId, doctor] as const;
    }),
  );
  const doctors = new Map(entries);

  return records.map((appointment) =>
    toPatientAppointmentView(appointment, doctors.get(appointment.doctorId) ?? null),
  );
}

/**
 * Loads every page of the patient's appointments for one backend status.
 *
 * `GET /api/v1/appointments/me` returns ascending results, so page 1 for a
 * status with many rows may only contain older visits. Unlike the dashboard,
 * the upcoming section cannot rely on the first page of an unfiltered query;
 * it sweeps each active status separately, bounded by the backend's 50-row
 * limit and a safety page cap.
 */
async function fetchAppointmentsForStatus(
  status: AppointmentStatus,
  signal: AbortSignal,
): Promise<AppointmentRecord[]> {
  const first = await listMyAppointments(
    { page: 1, limit: ACTIVE_APPOINTMENT_SWEEP_PAGE_SIZE, status },
    signal,
  );

  const reportedPages =
    typeof first.meta?.totalPages === "number" && Number.isFinite(first.meta.totalPages)
      ? Math.max(1, first.meta.totalPages)
      : 1;
  const totalPages = Math.min(reportedPages, ACTIVE_APPOINTMENT_SWEEP_MAX_PAGES);
  const records: AppointmentRecord[] = [...first.appointments];

  for (let page = 2; page <= totalPages; page += 1) {
    signal.throwIfAborted();
    const next = await listMyAppointments(
      { page, limit: ACTIVE_APPOINTMENT_SWEEP_PAGE_SIZE, status },
      signal,
    );
    records.push(...next.appointments);
  }

  return records;
}

/**
 * Upcoming appointments = every appointment whose backend status is active
 * (`pending`, `confirmed`, `in_progress`), fetched through one paginated
 * sweep per active status, deduplicated by id, enriched with public doctor
 * data and sorted soonest first.
 */
export async function loadUpcomingAppointments(
  signal: AbortSignal,
  resolver: PublicDoctorResolver,
): Promise<PatientAppointmentView[]> {
  const batches = await Promise.all(
    UPCOMING_APPOINTMENT_STATUSES.map((status) =>
      fetchAppointmentsForStatus(status, signal),
    ),
  );

  const byId = new Map<string, AppointmentRecord>();
  for (const record of batches.flat()) {
    if (!byId.has(record.id)) {
      byId.set(record.id, record);
    }
  }

  const views = await resolveAppointmentViews([...byId.values()], resolver);
  signal.throwIfAborted();
  return sortPatientAppointmentViewsAscending(views);
}

export interface AppointmentHistoryQuery {
  /** 1-based page number. */
  page: number;
  /** Defaults to `APPOINTMENT_HISTORY_PAGE_SIZE`, clamped to the backend maximum. */
  limit?: number;
  /** Optional single backend status filter; `null`/omitted means all statuses. */
  status?: AppointmentStatus | null;
}

export interface AppointmentHistoryResult extends AppointmentHistoryMeta {
  views: PatientAppointmentView[];
}

/**
 * One page of the patient's appointment history from
 * `GET /api/v1/appointments/me?page=<n>&limit=<limit>&status=<status>` (server
 * order, ascending). No patient id is ever sent: the backend scopes the query
 * to the authenticated patient from the bearer token.
 */
export async function loadAppointmentHistory(
  query: AppointmentHistoryQuery,
  signal: AbortSignal,
  resolver: PublicDoctorResolver,
): Promise<AppointmentHistoryResult> {
  const requestedLimit = Math.floor(query.limit ?? APPOINTMENT_HISTORY_PAGE_SIZE);
  const limit = Math.min(
    Math.max(Number.isFinite(requestedLimit) ? requestedLimit : APPOINTMENT_HISTORY_PAGE_SIZE, 1),
    PATIENT_APPOINTMENT_LIMITS.maxLimit,
  );
  const page = Math.max(1, Math.floor(query.page));

  const response = await listMyAppointments(
    { page, limit, ...(query.status ? { status: query.status } : {}) },
    signal,
  );
  const views = await resolveAppointmentViews(response.appointments, resolver);
  signal.throwIfAborted();

  const total =
    typeof response.meta?.total === "number" ? response.meta.total : response.appointments.length;
  const totalPages =
    typeof response.meta?.totalPages === "number"
      ? response.meta.totalPages
      : total === 0
        ? 0
        : Math.ceil(total / limit);

  return { views, page, limit, total, totalPages };
}

export type AppointmentDetailResult =
  | {
      state: "loaded";
      appointment: AppointmentRecord;
      doctor: PublicDoctorSummary | null;
      clinicName: string | null;
    }
  | { state: "invalid" }
  | { state: "not-found" }
  | { state: "forbidden" };

/**
 * Loads one appointment for the details page (`GET /api/v1/appointments/:id`)
 * and resolves its public doctor summary.
 *
 * Missing (`404`), unauthorized (`403`) and invalid-id (`400`) responses are
 * returned as explicit states so the page can show dedicated messages without
 * confusing them with retryable failures. Network, timeout, `5xx`, `401` and
 * other unexpected failures are thrown so `useAsyncResource` shows a retryable
 * error (and the shared API client handles session expiry for `401`).
 */
export async function loadAppointmentDetail(
  appointmentId: string,
  signal: AbortSignal,
  resolver: PublicDoctorResolver,
): Promise<AppointmentDetailResult> {
  if (!isValidAppointmentId(appointmentId)) {
    return { state: "invalid" };
  }

  try {
    const appointment = await getAppointmentById(appointmentId, signal);
    const doctor = await resolver.resolve(appointment.doctorId);
    signal.throwIfAborted();
    const view = toPatientAppointmentView(appointment, doctor);
    return {
      state: "loaded",
      appointment: view.appointment,
      doctor: view.doctor,
      clinicName: view.clinicName,
    };
  } catch (error) {
    if (signal.aborted || (error instanceof ApiError && error.kind === "canceled")) {
      throw error;
    }
    if (error instanceof ApiError) {
      if (error.status === 404) {
        return { state: "not-found" };
      }
      if (error.status === 403) {
        return { state: "forbidden" };
      }
      if (
        error.status === 400 &&
        (error.code === "INVALID_OBJECT_ID" ||
          error.details.some((detail) => detail.code === "INVALID_OBJECT_ID"))
      ) {
        return { state: "invalid" };
      }
    }
    throw error;
  }
}
