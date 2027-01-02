import { APPOINTMENT_STATUS_META } from "@/constants/appointment";
import { ROUTES } from "@/constants/routes";
import { ApiError } from "@/lib/api/errors";
import {
  comparePatientAppointmentViewsAscending,
  type PatientAppointmentView,
} from "@/lib/patient-dashboard";
import {
  APPOINTMENT_STATUSES,
  type AppointmentRecord,
  type AppointmentStatus,
  type CancelAppointmentRequest,
} from "@/types/appointment";

/**
 * Pure helpers for the patient "My Appointments" page
 * (`/patient/appointments`) and appointment details page
 * (`/patient/appointments/[id]`).
 *
 * Everything here mirrors verified backend contracts
 * (`server/src/modules/appointment/*`):
 * - `GET /api/v1/appointments/me` supports `page`, `limit` (max 50), `status`
 *   (one of the five backend statuses) and `date`; it is sorted ascending and
 *   does not accept a multi-status filter or a sort direction.
 * - `GET /api/v1/appointments/:id` returns the patient's own appointment, 404
 *   for a missing one, 403 for another patient's appointment and 400
 *   `INVALID_OBJECT_ID` for a malformed id.
 * - `PATCH /api/v1/appointments/:id/cancel` accepts only an optional
 *   `cancellationReason` (trimmed, max 1000 characters) and cancels only
 *   active appointments (`pending`, `confirmed`, `in_progress`); `completed`
 *   and `cancelled` appointments are rejected with 409.
 *
 * No helper in this module invents statuses, filters, or fields.
 */

const OBJECT_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;
const POSITIVE_INTEGER_PATTERN = /^\d+$/;

/** Page size used for the paginated "Appointment history" list. */
export const APPOINTMENT_HISTORY_PAGE_SIZE = 8;

/**
 * Backend maximum `limit` for `GET /api/v1/appointments/me`
 * (`PATIENT_APPOINTMENT_LIMITS.maxLimit`).
 */
export const ACTIVE_APPOINTMENT_SWEEP_PAGE_SIZE = 50;

/**
 * Safety cap for the per-status upcoming sweep (20 × 50 = 1,000 active
 * appointments per status). Mirrors the bounded sweep used by the booking
 * page so a malformed `meta.totalPages` can never loop forever.
 */
export const ACTIVE_APPOINTMENT_SWEEP_MAX_PAGES = 20;

/** Backend limit for `cancellationReason` (`CANCELLATION_REASON_MAX_LENGTH`). */
export const CANCELLATION_REASON_MAX_LENGTH = 1000;

/** True when `value` is a 24-character hexadecimal appointment id. */
export function isValidAppointmentId(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID_HEX_PATTERN.test(value);
}

/* -------------------------------------------------------------------------- */
/* Cancellable statuses                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Backend statuses a patient may cancel.
 *
 * `cancelAppointment` in `appointment.service.ts` rejects only `completed` and
 * `cancelled` (409), and `ALLOWED_STATUS_TRANSITIONS` allows `pending`,
 * `confirmed` and `in_progress` to move to `cancelled`. These are the same
 * active statuses that occupy a slot (`APPOINTMENT_ACTIVE_STATUSES`).
 */
export const CANCELLABLE_APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "in_progress",
] as const satisfies readonly AppointmentStatus[];

const CANCELLABLE_STATUS_SET: ReadonlySet<AppointmentStatus> = new Set(
  CANCELLABLE_APPOINTMENT_STATUSES,
);

/** True when the backend currently allows a patient to cancel this status. */
export function isCancellableAppointmentStatus(status: AppointmentStatus): boolean {
  return CANCELLABLE_STATUS_SET.has(status);
}

/**
 * True only when the appointment's current status can be cancelled by a
 * patient. Used to decide whether "Cancel Appointment" is shown at all.
 */
export function canCancelAppointment(
  appointment: Pick<AppointmentRecord, "status"> | null | undefined,
): boolean {
  return appointment ? CANCELLABLE_STATUS_SET.has(appointment.status) : false;
}

/* -------------------------------------------------------------------------- */
/* URL query state                                                            */
/* -------------------------------------------------------------------------- */

/** Minimal reader implemented by `URLSearchParams` and `useSearchParams()`. */
export interface SearchParamsReader {
  get(name: string): string | null;
}

export interface PatientAppointmentsQueryState {
  /** Validated backend status filter, or `null` for all statuses. */
  status: AppointmentStatus | null;
  /** 1-based history page number; defaults to 1. */
  page: number;
}

/** Accepts only the five backend statuses; anything else means "all statuses". */
export function parseAppointmentStatusParam(
  value: string | null | undefined,
): AppointmentStatus | null {
  if (typeof value !== "string") {
    return null;
  }
  return (APPOINTMENT_STATUSES as readonly string[]).includes(value)
    ? (value as AppointmentStatus)
    : null;
}

/** Parses a 1-based page number; invalid, zero, negative or unsafe values mean page 1. */
export function parseAppointmentPageParam(value: string | null | undefined): number {
  if (typeof value !== "string") {
    return 1;
  }
  const trimmed = value.trim();
  if (!POSITIVE_INTEGER_PATTERN.test(trimmed)) {
    return 1;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

/** Reads `?status=<status>&page=<n>` into a validated, defaulted state. */
export function parsePatientAppointmentsQuery(
  params: SearchParamsReader,
): PatientAppointmentsQueryState {
  return {
    status: parseAppointmentStatusParam(params.get("status")),
    page: parseAppointmentPageParam(params.get("page")),
  };
}

export interface PatientAppointmentsHrefOptions {
  status?: AppointmentStatus | null;
  page?: number | null;
}

/**
 * Builds the canonical `/patient/appointments` URL for a filter/page state.
 * Default values are omitted (`page=1`, no status filter) so links stay clean.
 */
export function buildPatientAppointmentsHref(
  options: PatientAppointmentsHrefOptions = {},
): string {
  const search = new URLSearchParams();
  if (options.status) {
    search.set("status", options.status);
  }
  if (
    typeof options.page === "number" &&
    Number.isSafeInteger(options.page) &&
    options.page > 1
  ) {
    search.set("page", String(options.page));
  }

  const query = search.toString();
  return query.length > 0 ? `${ROUTES.patient.appointments}?${query}` : ROUTES.patient.appointments;
}

/* -------------------------------------------------------------------------- */
/* Status filter options and pagination                                       */
/* -------------------------------------------------------------------------- */

export interface AppointmentStatusFilterOption {
  /** `null` is the unfiltered "All statuses" option. */
  value: AppointmentStatus | null;
  label: string;
}

/** Filter choices built from the real backend statuses plus an "all" option. */
export const APPOINTMENT_STATUS_FILTER_OPTIONS: readonly AppointmentStatusFilterOption[] = [
  { value: null, label: "All statuses" },
  ...APPOINTMENT_STATUSES.map((status) => ({
    value: status,
    label: APPOINTMENT_STATUS_META[status].label,
  })),
];

export type AppointmentPaginationItem = number | "ellipsis";

/**
 * Page numbers to show for a paginated list. Small totals show every page;
 * larger totals keep the first/last pages, a window around the current page,
 * and ellipses for the gaps.
 */
export function buildAppointmentPaginationItems(
  currentPage: number,
  totalPages: number,
): AppointmentPaginationItem[] {
  const safeTotal = Number.isSafeInteger(totalPages) && totalPages > 0 ? totalPages : 0;
  if (safeTotal === 0) {
    return [];
  }
  const safeCurrent = Math.min(
    Math.max(1, Number.isSafeInteger(currentPage) ? currentPage : 1),
    safeTotal,
  );

  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, index) => index + 1);
  }
  if (safeCurrent <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", safeTotal];
  }
  if (safeCurrent >= safeTotal - 3) {
    return [
      1,
      "ellipsis",
      safeTotal - 4,
      safeTotal - 3,
      safeTotal - 2,
      safeTotal - 1,
      safeTotal,
    ];
  }
  return [1, "ellipsis", safeCurrent - 1, safeCurrent, safeCurrent + 1, "ellipsis", safeTotal];
}

export interface AppointmentHistoryMeta {
  /** Requested 1-based page. */
  page: number;
  limit: number;
  /** Total matching records across all pages (`meta.total`). */
  total: number;
  /** Total pages (`meta.totalPages`, 0 when `total` is 0). */
  totalPages: number;
}

export interface AppointmentHistoryPageState {
  page: number;
  total: number;
  totalPages: number;
  /** Number of records returned for the requested page. */
  count: number;
}

/**
 * True when the requested page lies beyond the available history (for example
 * a stale or hand-edited `?page=` value). The caller shows an out-of-range
 * state with a link to a real page instead of pretending the patient has no
 * appointments.
 */
export function isHistoryPageOutOfRange(state: AppointmentHistoryPageState): boolean {
  if (state.total <= 0) {
    return false;
  }
  if (state.count === 0) {
    return true;
  }
  return state.page > Math.max(1, state.totalPages);
}

/** Nearest valid page for an out-of-range request (clamped to the last page). */
export function getSuggestedHistoryPage(
  meta: Pick<AppointmentHistoryMeta, "page" | "totalPages">,
): number {
  const lastPage = Math.max(1, meta.totalPages);
  return Math.min(lastPage, Math.max(1, meta.page));
}

/* -------------------------------------------------------------------------- */
/* Sorting                                                                    */
/* -------------------------------------------------------------------------- */

/** Chronological order (appointment date, start time, createdAt, id), soonest first. */
export function sortPatientAppointmentViewsAscending(
  views: readonly PatientAppointmentView[],
): PatientAppointmentView[] {
  return [...views].sort(comparePatientAppointmentViewsAscending);
}

/* -------------------------------------------------------------------------- */
/* Cancellation payload, validation and error mapping                         */
/* -------------------------------------------------------------------------- */

/**
 * Builds the exact body for `PATCH /api/v1/appointments/:id/cancel`.
 * Only a non-empty trimmed `cancellationReason` is sent; otherwise `{}` so the
 * backend stores `null`. No status or patient identifier is ever included.
 */
export function buildCancelAppointmentPayload(reason: string): CancelAppointmentRequest {
  const trimmed = reason.trim();
  return trimmed.length > 0 ? { cancellationReason: trimmed } : {};
}

/** Mirrors the backend's trimmed 1000-character limit for the reason. */
export function getCancellationReasonError(reason: string): string | null {
  if (reason.trim().length <= CANCELLATION_REASON_MAX_LENGTH) {
    return null;
  }
  return `Cancellation reason must be at most ${CANCELLATION_REASON_MAX_LENGTH} characters.`;
}

export type CancellationErrorKind =
  | "session-expired"
  | "conflict"
  | "not-found"
  | "forbidden"
  | "validation"
  | "rate-limited"
  | "network"
  | "server"
  | "unknown";

export interface CancellationErrorInfo {
  kind: CancellationErrorKind;
  /** Short heading for a page-level notice (when the dialog closes). */
  title: string;
  /** Safe explanation shown in a page-level notice (when the dialog closes). */
  message: string;
  /** Inline error for the cancellation reason field (validation errors). */
  fieldError: string | null;
  /** Inline error shown inside the dialog (validation / rate-limit errors). */
  dialogError: string | null;
  /** `false` keeps the dialog open so the patient can correct or retry. */
  closeDialog: boolean;
  /** `true` re-fetches the appointment from the backend to show its real state. */
  refreshAppointment: boolean;
}

function extractCancellationReasonFieldError(error: ApiError): string | null {
  for (const detail of error.details) {
    if (detail.field !== "cancellationReason") {
      continue;
    }
    if (detail.code === "INVALID_TEXT") {
      return `Cancellation reason must be at most ${CANCELLATION_REASON_MAX_LENGTH} characters.`;
    }
    return detail.message;
  }
  return null;
}

function isInvalidObjectIdError(error: ApiError): boolean {
  return (
    error.code === "INVALID_OBJECT_ID" ||
    error.details.some((detail) => detail.code === "INVALID_OBJECT_ID")
  );
}

/**
 * Maps any cancellation failure onto safe copy plus what the UI should do.
 *
 * - `400`/`422` validation and `429` rate limits keep the dialog open with an
 *   inline error (never refreshing or claiming anything changed).
 * - `409` (completed/cancelled or concurrent change), `404`, `403`, network,
 *   timeout, `5xx`, and malformed 2xx responses close the dialog, show a
 *   warning notice, and ask the page to re-fetch the appointment so the real
 *   server state is displayed.
 * - `401` is handled by the shared API client (session cleared + redirect);
 *   the dialog only closes.
 */
export function classifyCancellationError(error: unknown): CancellationErrorInfo {
  const refreshAndClose = (
    kind: CancellationErrorKind,
    title: string,
    message: string,
  ): CancellationErrorInfo => ({
    kind,
    title,
    message,
    fieldError: null,
    dialogError: null,
    closeDialog: true,
    refreshAppointment: true,
  });

  if (!(error instanceof ApiError)) {
    return refreshAndClose(
      "unknown",
      "Cancellation not confirmed",
      "Something went wrong before the cancellation was confirmed. We've refreshed the appointment to show its latest status; try again if it is still active.",
    );
  }

  if (error.status === 401) {
    return {
      kind: "session-expired",
      title: "Your session has expired",
      message: "Please sign in again to manage your appointments.",
      fieldError: null,
      dialogError: null,
      closeDialog: true,
      refreshAppointment: false,
    };
  }

  if (error.status === 409) {
    return refreshAndClose(
      "conflict",
      "This appointment can't be cancelled",
      "Its status changed before the cancellation was confirmed — it may already be completed or cancelled. We've refreshed the appointment to show its latest status.",
    );
  }

  if (error.status === 404 || isInvalidObjectIdError(error)) {
    return refreshAndClose(
      "not-found",
      "Appointment not found",
      "This appointment no longer exists on your account. We've refreshed the page to check its latest status.",
    );
  }

  if (error.status === 403) {
    return refreshAndClose(
      "forbidden",
      "You can't cancel this appointment",
      "Only the patient who owns an appointment can cancel it. We've refreshed the appointment to show its latest status.",
    );
  }

  if (error.status === 400 || error.status === 422) {
    const fieldError = extractCancellationReasonFieldError(error);
    return {
      kind: "validation",
      title: "We couldn't cancel this appointment",
      message: "Please review the cancellation details and try again.",
      fieldError,
      dialogError: fieldError
        ? "Your appointment was not cancelled. Check the highlighted field and try again."
        : "Your appointment was not cancelled. Please check the details and try again.",
      closeDialog: false,
      refreshAppointment: false,
    };
  }

  if (error.status === 429) {
    return {
      kind: "rate-limited",
      title: "Too many cancellation attempts",
      message: "Please wait a moment before trying again.",
      fieldError: null,
      dialogError: "Too many cancellation attempts. Please wait a moment and try again.",
      closeDialog: false,
      refreshAppointment: false,
    };
  }

  if (error.kind === "network" || error.kind === "timeout") {
    return refreshAndClose(
      "network",
      "Cancellation not confirmed",
      "We couldn't confirm whether your cancellation reached CareSync. Check your connection — we've refreshed the appointment to show its latest status.",
    );
  }

  if (error.kind === "server" || error.code === "INVALID_CANCELLATION_RESPONSE") {
    return refreshAndClose(
      "server",
      "Cancellation not confirmed",
      "CareSync couldn't confirm the cancellation. We've refreshed the appointment to show its latest status; try again if it is still active.",
    );
  }

  return refreshAndClose(
    "unknown",
    "Cancellation not confirmed",
    "Something went wrong before the cancellation was confirmed. We've refreshed the appointment to show its latest status; try again if it is still active.",
  );
}
