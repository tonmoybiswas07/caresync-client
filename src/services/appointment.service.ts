import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { PaginationMeta } from "@/types/api";
import {
  APPOINTMENT_STATUSES,
  type AppointmentRecord,
  type AppointmentStatus,
  type BookAppointmentRequest,
  type CancelAppointmentRequest,
} from "@/types/appointment";

const APPOINTMENTS_BASE_PATH = "/appointments";
const DATE_YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Backend limits for `GET /api/v1/appointments/me`
 * (`validateListAppointmentsQuery` in `appointment.validation.ts`).
 */
export const PATIENT_APPOINTMENT_LIMITS = {
  maxLimit: 50,
} as const;

export interface ListMyAppointmentsParams {
  /** 1-based page number. Defaults to 1 on the backend. */
  page?: number;
  /** 1–50; the backend default is 20. */
  limit?: number;
  /** Optional status filter; must be one of the backend appointment statuses. */
  status?: AppointmentStatus;
  /** Exact UTC calendar day in `YYYY-MM-DD` format. */
  date?: string;
}

/** `data` + `meta` payload of `GET /api/v1/appointments/me`. */
export interface MyAppointmentsResponse {
  appointments: AppointmentRecord[];
  meta: PaginationMeta;
}

/**
 * `GET /api/v1/appointments/me` — the authenticated patient's own
 * appointments, paginated. The shared API client attaches the bearer token and
 * the backend scopes the query to the authenticated user (`patientId` from the
 * verified token); no patient id is ever sent from the client.
 *
 * Uses the shared API client so a `401` clears the session and triggers the
 * provider's session-expired flow. Out-of-range paging values are clamped and
 * an invalid status/date is dropped instead of producing a validation error.
 */
export async function listMyAppointments(
  params: ListMyAppointmentsParams = {},
  signal?: AbortSignal,
): Promise<MyAppointmentsResponse> {
  const query: Record<string, string | number> = {};

  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    query.page = Math.max(1, Math.floor(params.page));
  }
  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    query.limit = Math.min(
      Math.max(Math.floor(params.limit), 1),
      PATIENT_APPOINTMENT_LIMITS.maxLimit,
    );
  }
  if (
    params.status &&
    (APPOINTMENT_STATUSES as readonly string[]).includes(params.status)
  ) {
    query.status = params.status;
  }

  const date = params.date?.trim();
  if (date && DATE_YMD_PATTERN.test(date)) {
    query.date = date;
  }

  const response = await apiRequest<{ appointments: AppointmentRecord[] }, PaginationMeta>({
    method: "GET",
    url: `${APPOINTMENTS_BASE_PATH}/me`,
    params: query,
    signal,
  });

  return {
    appointments: response.data.appointments,
    meta: response.meta,
  };
}

/**
 * `POST /api/v1/appointments` — books one published slot for the authenticated
 * patient.
 *
 * - Sent through the shared API client with the bearer token attached (never
 *   `skipAuth`), so a `401` clears the session and triggers the session-expired
 *   flow. The backend takes the patient from the verified token.
 * - The request body is rebuilt from an allow-list: only `slotId` and optional
 *   non-empty `reasonForVisit` / `symptoms` (and a valid `consultationMode` if
 *   ever supplied). Identity, doctor, date/time and fee are never sent.
 * - Resolves with the backend-created `AppointmentRecord` only when the API
 *   confirms creation (HTTP 201 with `data.appointment`). Every failure
 *   (validation, 409 slot conflict, network, server) throws a normalized
 *   `ApiError`.
 */
export async function bookAppointment(
  payload: BookAppointmentRequest,
  signal?: AbortSignal,
): Promise<AppointmentRecord> {
  const body: BookAppointmentRequest = { slotId: payload.slotId };

  if (payload.consultationMode === "online" || payload.consultationMode === "in_person") {
    body.consultationMode = payload.consultationMode;
  }

  const reasonForVisit = payload.reasonForVisit?.trim();
  if (reasonForVisit) {
    body.reasonForVisit = reasonForVisit;
  }

  const symptoms = payload.symptoms?.trim();
  if (symptoms) {
    body.symptoms = symptoms;
  }

  const response = await apiRequest<{ appointment: AppointmentRecord }>({
    method: "POST",
    url: APPOINTMENTS_BASE_PATH,
    data: body,
    signal,
  });

  const appointment = response.data?.appointment;
  if (!appointment || typeof appointment.id !== "string" || appointment.id.length === 0) {
    // A 2xx envelope without a created appointment is not proof of booking.
    throw new ApiError({
      message:
        "CareSync returned an unexpected booking response. Check My Appointments before trying again.",
      code: "INVALID_BOOKING_RESPONSE",
      kind: "server",
      isRetryable: true,
    });
  }

  return appointment;
}

/**
 * `GET /api/v1/appointments/:id` — one appointment owned by the authenticated
 * patient (the backend also allows operators/admins, and returns `404` for a
 * missing appointment and `403` when a patient requests another patient's
 * appointment).
 *
 * Sent through the shared API client with the bearer token attached, so a
 * `401` clears the session and triggers the session-expired flow. A 2xx
 * envelope without an appointment is treated as an invalid response.
 */
export async function getAppointmentById(
  appointmentId: string,
  signal?: AbortSignal,
): Promise<AppointmentRecord> {
  const response = await apiRequest<{ appointment: AppointmentRecord }>({
    method: "GET",
    url: `${APPOINTMENTS_BASE_PATH}/${encodeURIComponent(appointmentId)}`,
    signal,
  });

  const appointment = response.data?.appointment;
  if (
    !appointment ||
    typeof appointment.id !== "string" ||
    appointment.id.length === 0 ||
    appointment.id.toLowerCase() !== appointmentId.toLowerCase()
  ) {
    throw new ApiError({
      message: "CareSync returned an unexpected appointment response. Please try again.",
      code: "INVALID_APPOINTMENT_RESPONSE",
      kind: "server",
      isRetryable: true,
    });
  }

  return appointment;
}

/**
 * `PATCH /api/v1/appointments/:id/cancel` — asks the backend to cancel one
 * appointment. Ownership and status eligibility are enforced by the backend.
 *
 * - The request body is rebuilt from an allow-list: only a non-empty, trimmed
 *   `cancellationReason` is sent; otherwise the body is `{}` (the backend
 *   stores `null`). A status is never sent.
 * - Resolves with the updated appointment **only** when the backend confirms
 *   the cancellation (HTTP 200 with `data.appointment.status === "cancelled"`).
 *   Every other outcome — rejection, network failure, timeout, or a 2xx body
 *   that does not show a cancelled appointment — throws a normalized
 *   `ApiError` (`INVALID_CANCELLATION_RESPONSE` for the malformed 2xx case) so
 *   the UI never shows success before the backend confirms it.
 */
export async function cancelAppointment(
  appointmentId: string,
  payload: CancelAppointmentRequest = {},
  signal?: AbortSignal,
): Promise<AppointmentRecord> {
  const body: CancelAppointmentRequest = {};
  const cancellationReason = payload.cancellationReason?.trim();
  if (cancellationReason) {
    body.cancellationReason = cancellationReason;
  }

  const response = await apiRequest<{ appointment: AppointmentRecord }>({
    method: "PATCH",
    url: `${APPOINTMENTS_BASE_PATH}/${encodeURIComponent(appointmentId)}/cancel`,
    data: body,
    signal,
  });

  const appointment = response.data?.appointment;
  if (
    !appointment ||
    typeof appointment.id !== "string" ||
    appointment.id.length === 0 ||
    appointment.id.toLowerCase() !== appointmentId.toLowerCase() ||
    appointment.status !== "cancelled"
  ) {
    throw new ApiError({
      message:
        "CareSync returned an unexpected cancellation response. Refresh this appointment to check its current status.",
      code: "INVALID_CANCELLATION_RESPONSE",
      kind: "server",
      isRetryable: true,
    });
  }

  return appointment;
}

export interface AllMyAppointmentsResult {
  appointments: AppointmentRecord[];
  /** Total reported by the backend (`meta.total`), covering all pages. */
  total: number;
  /**
   * True only when every page was loaded, the backend reported a consistent
   * total across pages, and the deduplicated record count matches that total.
   * Statistics must not be calculated when this is false.
   */
  complete: boolean;
}

/**
 * Loads every page of the authenticated patient's appointments.
 *
 * The backend limits `limit` to 50, so a single paginated response is never
 * treated as the complete set. Every page is fetched before returning and the
 * result is checked against `meta.total`; callers can then compute exact
 * statistics from complete, authorized appointment data.
 */
export async function fetchAllMyAppointments(
  signal?: AbortSignal,
): Promise<AllMyAppointmentsResult> {
  const first = await listMyAppointments(
    { page: 1, limit: PATIENT_APPOINTMENT_LIMITS.maxLimit },
    signal,
  );

  const total = first.meta.total;
  const totalPages = Math.max(1, first.meta.totalPages);
  const records: AppointmentRecord[] = [...first.appointments];
  let totalsAreConsistent = true;

  for (let page = 2; page <= totalPages; page += 1) {
    signal?.throwIfAborted();

    const next = await listMyAppointments(
      { page, limit: PATIENT_APPOINTMENT_LIMITS.maxLimit },
      signal,
    );
    if (next.meta.total !== total) {
      totalsAreConsistent = false;
    }
    records.push(...next.appointments);
  }

  // Deduplicate by appointment id in case a record moves between pages while
  // the sweep is in progress.
  const byId = new Map<string, AppointmentRecord>();
  for (const record of records) {
    if (!byId.has(record.id)) {
      byId.set(record.id, record);
    }
  }
  const appointments = [...byId.values()];

  return {
    appointments,
    total,
    complete: totalsAreConsistent && appointments.length === total,
  };
}
