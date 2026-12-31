/**
 * Small, dependency-free formatting helpers used by presentational components.
 * Every helper returns `null` for missing or invalid input so callers can decide
 * on a graceful fallback instead of rendering "NaN" or "Invalid Date".
 */

const DEFAULT_CURRENCY = "BDT";
const DEFAULT_LOCALE = "en-US";

export interface FormatCurrencyOptions {
  /** ISO 4217 currency code. Defaults to BDT (backend payment default). */
  currency?: string;
  locale?: string;
}

/** Formats a consultation fee or payment amount, e.g. `BDT 500`. */
export function formatCurrency(
  amount: number | null | undefined,
  options: FormatCurrencyOptions = {},
): string | null {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return null;
  }

  const { currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE } = options;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export interface FormatDateOptions {
  /** IANA time zone. Appointment dates are stored at UTC midnight, so UTC is the default. */
  timeZone?: string;
  locale?: string;
}

/** Formats an ISO date / Date value as `29 Dec 2026`. */
export function formatDate(
  value: string | Date | null | undefined,
  options: FormatDateOptions = {},
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const { timeZone = "UTC", locale = DEFAULT_LOCALE } = options;
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone,
    }).format(date);
  } catch {
    return null;
  }
}

/**
 * Formats an ISO date / Date value with its weekday, e.g. `Thu, Dec 31, 2026`.
 * Uses UTC by default for the same reason as `formatDate`.
 */
export function formatWeekday(
  value: string | Date | null | undefined,
  options: FormatDateOptions = {},
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const { timeZone = "UTC", locale = DEFAULT_LOCALE } = options;
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone,
    }).format(date);
  } catch {
    return null;
  }
}

/** Converts a 24-hour `HH:MM` time string to `h:mm AM/PM`. */
export function formatTime(time: string | null | undefined): string | null {
  if (!time) {
    return null;
  }

  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  if (!match) {
    return null;
  }

  const hours24 = Number(match[1]);
  const minutes = match[2];
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
}

/** Formats a start/end time pair, e.g. `10:30 AM – 11:00 AM`. */
export function formatTimeRange(
  startTime: string | null | undefined,
  endTime: string | null | undefined,
): string | null {
  const start = formatTime(startTime);
  const end = formatTime(endTime);

  if (start && end) {
    return `${start} – ${end}`;
  }
  return start ?? end;
}

/** Leading titles skipped when deriving avatar initials ("Dr. Farzana Akter" → "FA"). */
const HONORIFIC_PATTERN = /^(dr|prof|mr|mrs|ms|mx|miss)\.?$/i;

/**
 * Returns up to `max` uppercase initials for an avatar fallback. A leading
 * honorific (`Dr.`, `Prof.`, …) is ignored when a name follows it, so doctors
 * show their given/family initials instead of "DF".
 */
export function getInitials(name: string | null | undefined, max = 2): string {
  if (!name) {
    return "";
  }

  const parts = name.trim().split(/\s+/).filter(Boolean);
  const meaningful =
    parts.length > 1 && HONORIFIC_PATTERN.test(parts[0]) ? parts.slice(1) : parts;

  return meaningful
    .slice(0, max)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Converts an enum-like value (`in_progress`) into readable text (`In progress`). */
export function humanizeEnum(value: string): string {
  const spaced = value.replace(/[_-]+/g, " ").trim();
  return spaced.length > 0 ? spaced[0].toUpperCase() + spaced.slice(1) : "";
}
