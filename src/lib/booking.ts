import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { groupAvailableSlotsByDay } from "@/lib/doctor-details";
import type { BookAppointmentRequest } from "@/types/appointment";
import type { User } from "@/types/auth";
import type { PublicDoctorSlot } from "@/types/slot";

/**
 * Pure helpers for the patient appointment booking flow
 * (`/patient/book-appointment/[doctorId]`).
 *
 * Everything here is derived from verified backend contracts:
 * - `POST /api/v1/appointments` body (`server/src/modules/appointment/appointment.validation.ts`)
 * - `GET /api/v1/doctors/:doctorId/slots` (`server/src/modules/slot/slot.service.ts`)
 *
 * Calendar dates are UTC calendar days (`YYYY-MM-DD`) because the backend
 * stores slot dates at UTC midnight and filters availability using UTC "today".
 */

/** Backend text limits for `POST /api/v1/appointments`. */
export const BOOKING_TEXT_LIMITS = {
  reasonForVisit: 1000,
  symptoms: 2000,
} as const;

/**
 * Bounds for the paginated public slot sweep. The backend caps `limit` at 50
 * (`slot.validation.ts`); the page cap keeps a doctor with an unusually large
 * schedule from triggering an unbounded number of requests.
 */
export const BOOKING_SLOT_SWEEP = {
  pageSize: 50,
  maxPages: 20,
} as const;

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;

/** Current UTC calendar day as `YYYY-MM-DD`. */
export function todayUtcKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Converts an ISO date/timestamp into its UTC calendar day (`YYYY-MM-DD`). */
export function toUtcDateKey(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/** Parses a valid `YYYY-MM-DD` UTC calendar day into a UTC-midnight `Date`. */
export function parseUtcDateKey(value: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/** True when `dateKey` is a valid UTC calendar day. */
export function isValidUtcDateKey(value: string): boolean {
  return parseUtcDateKey(value) !== null;
}

/** True when a `YYYY-MM-DD` day is before the supplied UTC "today". */
export function isPastUtcDateKey(dateKey: string, todayKey: string): boolean {
  return dateKey < todayKey;
}

/** A date that has at least one backend-confirmed available slot. */
export interface AvailableBookingDate {
  /** UTC calendar day in `YYYY-MM-DD` format. */
  date: string;
  /** Number of published available slots on that day. */
  slotCount: number;
}

/**
 * Derives selectable booking dates from the public slots returned by the
 * backend. Only `status: "available"` slots for this doctor on or after today
 * (UTC) can produce a date, so the picker never invents availability.
 */
export function buildAvailableDates(
  slots: readonly PublicDoctorSlot[],
  doctorId: string,
  todayKey: string = todayUtcKey(),
): AvailableBookingDate[] {
  return groupAvailableSlotsByDay(slots, doctorId)
    .filter((day) => !isPastUtcDateKey(day.date, todayKey))
    .map((day) => ({ date: day.date, slotCount: day.slots.length }));
}

/**
 * Slots for one selected UTC day belonging to this doctor, sorted
 * chronologically. Availability status is preserved so the time selector can
 * disable any slot the backend has not marked `"available"`.
 */
export function selectSlotsForDate(
  slots: readonly PublicDoctorSlot[],
  doctorId: string,
  dateKey: string,
): PublicDoctorSlot[] {
  const targetDoctorId = doctorId.toLowerCase();

  return slots
    .filter(
      (slot) =>
        slot.doctorId.toLowerCase() === targetDoctorId && toUtcDateKey(slot.date) === dateKey,
    )
    .sort(
      (left, right) =>
        left.startTime.localeCompare(right.startTime) ||
        left.endTime.localeCompare(right.endTime) ||
        left.id.localeCompare(right.id),
    );
}

/* -------------------------------------------------------------------------- */
/* UTC month calendar helpers                                                  */
/* -------------------------------------------------------------------------- */

export interface UtcMonthParts {
  year: number;
  /** 1-based month (1 = January). */
  month: number;
}

/** Parses `YYYY-MM` into numeric parts, or `null` when malformed. */
export function monthKeyToParts(monthKey: string): UtcMonthParts | null {
  const match = MONTH_KEY_PATTERN.exec(monthKey);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    return null;
  }
  return { year, month };
}

function formatMonthKey(year: number, month: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

/** `YYYY-MM` month key for a valid `YYYY-MM-DD` calendar day. */
export function monthKeyFromDateKey(dateKey: string): string | null {
  return parseUtcDateKey(dateKey) ? dateKey.slice(0, 7) : null;
}

/** Shifts a `YYYY-MM` month key by `delta` months. */
export function shiftMonthKey(monthKey: string, delta: number): string {
  const parts = monthKeyToParts(monthKey);
  if (!parts) {
    return monthKey;
  }
  const date = new Date(Date.UTC(parts.year, parts.month - 1 + delta, 1));
  return formatMonthKey(date.getUTCFullYear(), date.getUTCMonth() + 1);
}

/** Formats a `YYYY-MM` month key as `January 2027`. */
export function formatUtcMonthLabel(monthKey: string): string {
  const parts = monthKeyToParts(monthKey);
  if (!parts) {
    return monthKey;
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(parts.year, parts.month - 1, 1)));
  } catch {
    return monthKey;
  }
}

/** Formats a `YYYY-MM-DD` day as `Monday, January 5, 2027`. */
export function formatUtcLongDateLabel(dateKey: string): string {
  const date = parseUtcDateKey(dateKey);
  if (!date) {
    return dateKey;
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return dateKey;
  }
}

export interface UtcCalendarCell {
  dateKey: string;
  dayOfMonth: number;
}

/**
 * Builds a Monday-first month grid for a `YYYY-MM` key. Leading/trailing cells
 * that fall outside the month are `null`; the length is always a multiple of 7.
 */
export function buildUtcMonthGrid(monthKey: string): Array<UtcCalendarCell | null> {
  const parts = monthKeyToParts(monthKey);
  if (!parts) {
    return [];
  }
  const { year, month } = parts;
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  // Convert Sunday-first (0..6) to Monday-first (0..6).
  const leadingBlanks = (firstWeekday + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const cells: Array<UtcCalendarCell | null> = Array.from({ length: leadingBlanks }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      dateKey: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      dayOfMonth: day,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

/* -------------------------------------------------------------------------- */
/* Patient information + booking payload                                       */
/* -------------------------------------------------------------------------- */

/**
 * Client-side schema for the only editable booking fields. It mirrors the
 * backend rules (`reasonForVisit` max 1000, `symptoms` max 2000, both optional
 * after trimming). Patient identity is never part of this form.
 */
export const patientInformationSchema = z.object({
  reasonForVisit: z
    .string()
    .trim()
    .max(BOOKING_TEXT_LIMITS.reasonForVisit, {
      error: `Reason for visit must be at most ${BOOKING_TEXT_LIMITS.reasonForVisit} characters.`,
    }),
  symptoms: z
    .string()
    .trim()
    .max(BOOKING_TEXT_LIMITS.symptoms, {
      error: `Additional notes must be at most ${BOOKING_TEXT_LIMITS.symptoms} characters.`,
    }),
});

export type PatientInformationFormValues = z.infer<typeof patientInformationSchema>;

export const EMPTY_PATIENT_INFORMATION: PatientInformationFormValues = {
  reasonForVisit: "",
  symptoms: "",
};

/**
 * Builds the exact backend body for `POST /api/v1/appointments`.
 *
 * Only backend-allowed keys are included. Empty optional text is omitted
 * (the backend treats missing/null/blank as `null`). Patient identity, doctor,
 * date/time and fee are never sent: the server derives them from the bearer
 * token and the selected slot.
 */
export function buildBookAppointmentPayload(
  slotId: string,
  values: PatientInformationFormValues,
): BookAppointmentRequest {
  const reasonForVisit = values.reasonForVisit.trim();
  const symptoms = values.symptoms.trim();

  return {
    slotId,
    ...(reasonForVisit.length > 0 ? { reasonForVisit } : {}),
    ...(symptoms.length > 0 ? { symptoms } : {}),
  };
}

/** Patient info shown in the booking UI, sourced only from the auth session. */
export interface BookingPatient {
  name: string;
  email: string;
  /** Backend `User` has no phone field, so this is always `null` for now. */
  phone: string | null;
}

/** Derives display-only patient details from the authenticated session user. */
export function buildBookingPatient(user: User | null | undefined): BookingPatient {
  const name = user?.name?.trim();
  const email = user?.email?.trim();

  return {
    name: name && name.length > 0 ? name : "Patient",
    email: email && email.length > 0 ? email : "Not provided",
    phone: null,
  };
}

/* -------------------------------------------------------------------------- */
/* Booking error mapping                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Backend error codes that mean the selected slot can no longer be booked
 * (`appointment.service.ts` / `appointment.validation.ts`). When one of these
 * is returned, the UI refreshes availability and asks for another slot.
 */
const SLOT_CONFLICT_CODES: ReadonlySet<string> = new Set([
  "SLOT_NOT_AVAILABLE",
  "SLOT_ALREADY_BOOKED",
  "SLOT_NOT_FOUND",
  "PAST_SLOT_NOT_ALLOWED",
  "SLOT_MODE_MISMATCH",
]);

export function isSlotConflictCode(code: string | null | undefined): boolean {
  return typeof code === "string" && SLOT_CONFLICT_CODES.has(code);
}

/** True when the backend rejected the booking because the slot is not usable. */
export function isSlotConflictError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  return (
    isSlotConflictCode(error.code) ||
    error.details.some((detail) => isSlotConflictCode(detail.code))
  );
}

export type BookingErrorKind =
  | "slot-conflict"
  | "session-expired"
  | "validation"
  | "forbidden"
  | "unavailable"
  | "network"
  | "server"
  | "rate-limited"
  | "unknown";

export interface BookingErrorInfo {
  kind: BookingErrorKind;
  title: string;
  message: string;
  /** Backend field errors safe to attach to matching form fields. */
  fieldErrors: Partial<Record<keyof PatientInformationFormValues, string>>;
  /** True when availability and slots must be reloaded from the API. */
  refreshAvailability: boolean;
}

function extractBookingFieldErrors(
  error: ApiError,
): Partial<Record<keyof PatientInformationFormValues, string>> {
  const fieldErrors: Partial<Record<keyof PatientInformationFormValues, string>> = {};

  for (const detail of error.details) {
    if (detail.field === "reasonForVisit" && !fieldErrors.reasonForVisit) {
      fieldErrors.reasonForVisit =
        detail.code === "INVALID_TEXT"
          ? `Reason for visit must be at most ${BOOKING_TEXT_LIMITS.reasonForVisit} characters.`
          : detail.message;
    }
    if (detail.field === "symptoms" && !fieldErrors.symptoms) {
      fieldErrors.symptoms =
        detail.code === "INVALID_TEXT"
          ? `Additional notes must be at most ${BOOKING_TEXT_LIMITS.symptoms} characters.`
          : detail.message;
    }
  }

  return fieldErrors;
}

/**
 * Maps any booking failure onto safe, user-facing copy plus the UI action it
 * requires. Only `slot-conflict` asks the caller to refresh availability; the
 * backend remains the authority that prevents double booking.
 */
export function classifyBookingError(error: unknown): BookingErrorInfo {
  if (!(error instanceof ApiError)) {
    return {
      kind: "unknown",
      title: "We couldn't book your appointment",
      message:
        "Something unexpected went wrong before your appointment was confirmed. Please try again.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (isSlotConflictError(error)) {
    return {
      kind: "slot-conflict",
      title: "That time slot is no longer available",
      message:
        "It was just taken or is no longer open for booking. We've refreshed this doctor's availability — please choose another date or time.",
      fieldErrors: {},
      refreshAvailability: true,
    };
  }

  if (error.code === "INVALID_BOOKING_RESPONSE") {
    return {
      kind: "server",
      title: "We couldn't confirm your appointment",
      message: error.message,
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.code === "DOCTOR_NOT_APPROVED" || error.code === "DOCTOR_INACTIVE") {
    return {
      kind: "forbidden",
      title: "This doctor isn't accepting appointments",
      message:
        "This doctor can't receive new appointments right now. Please choose another verified specialist.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.code === "CLINIC_INACTIVE") {
    return {
      kind: "unavailable",
      title: "This clinic isn't accepting appointments",
      message:
        "The clinic for this slot is no longer active, so this appointment can't be booked. Please choose another doctor or contact support.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.status === 401) {
    return {
      kind: "session-expired",
      title: "Your session has expired",
      message: "Please sign in again to finish booking your appointment.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.status === 403) {
    return {
      kind: "forbidden",
      title: "A patient account is required",
      message:
        error.message ||
        "Only patient accounts can book appointments. Sign in with a patient account and try again.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.status === 400 || error.status === 422) {
    const fieldErrors = extractBookingFieldErrors(error);
    const hasFieldErrors = Object.keys(fieldErrors).length > 0;
    return {
      kind: "validation",
      title: "Please review your booking details",
      message: hasFieldErrors
        ? "Some of the details you entered couldn't be accepted. Check the highlighted fields and try again."
        : error.message,
      fieldErrors,
      refreshAvailability: false,
    };
  }

  if (error.status === 429) {
    return {
      kind: "rate-limited",
      title: "Too many booking attempts",
      message: "Please wait a moment before trying to book again.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.kind === "network" || error.kind === "timeout") {
    return {
      kind: "network",
      title: "Connection problem",
      message:
        "We couldn't confirm whether your booking reached CareSync. Check your connection, then review My Appointments before trying again.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  if (error.kind === "server" || (error.status !== null && error.status >= 500)) {
    return {
      kind: "server",
      title: "CareSync is temporarily unavailable",
      message:
        "We couldn't create your appointment because the server ran into a problem. No confirmation was received — please try again in a moment.",
      fieldErrors: {},
      refreshAvailability: false,
    };
  }

  return {
    kind: "unknown",
    title: "We couldn't book your appointment",
    message: error.message,
    fieldErrors: {},
    refreshAvailability: false,
  };
}
