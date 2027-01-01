import { apiRequest } from "@/lib/api/client";
import type { PaginationMeta } from "@/types/api";
import {
  APPOINTMENT_STATUSES,
  type AppointmentRecord,
  type AppointmentStatus,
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
