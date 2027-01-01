import { apiRequest } from "@/lib/api/client";
import type { PaginationMeta } from "@/types/api";
import type { PublicDoctorDetailResponse, PublicDoctorSummary } from "@/types/doctor";
import type { PublicDoctorSlot } from "@/types/slot";

const DOCTORS_BASE_PATH = "/doctors";

/** Backend limits for `GET /doctors/:doctorId/slots` (`slot.validation.ts`). */
export const DOCTOR_SLOT_LIMITS = {
  defaultLimit: 20,
  maxLimit: 50,
} as const;

const DATE_YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Sort fields accepted by `GET /doctors` (`doctor.validation.ts`). */
export const DOCTOR_SORT_FIELDS = ["rating", "experience", "fee", "name"] as const;
export type DoctorSortField = (typeof DOCTOR_SORT_FIELDS)[number];

export const DOCTOR_SORT_ORDERS = ["asc", "desc"] as const;
export type DoctorSortOrder = (typeof DOCTOR_SORT_ORDERS)[number];

/** Backend limits for `GET /doctors` (`page` ≥ 1, `limit` 1–50). */
export const DOCTOR_LIST_LIMITS = {
  maxLimit: 50,
  maxSearchLength: 100,
  maxSpecializationLength: 120,
  maxExperienceYears: 80,
  maxRating: 5,
} as const;

const OBJECT_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;

/** `data` payload of `GET /api/v1/doctors`. */
export interface PublicDoctorListResponse {
  results: PublicDoctorSummary[];
  currentPage: number;
  limit: number;
  totalResults: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Supported query parameters of `GET /api/v1/doctors`
 * (`validateListPublicDoctorsQuery` in the backend).
 */
export interface ListPublicDoctorsParams {
  /** Matches doctor name, professional title or specialization (≤ 100 chars). */
  search?: string;
  /** Case-insensitive specialization match (≤ 120 chars). */
  specialization?: string;
  /** Active clinic ObjectId (24 hex characters). */
  clinicId?: string;
  /** Minimum consultation fee (≥ 0). */
  minFee?: number;
  /** Maximum consultation fee (≥ 0, must be ≥ `minFee`). */
  maxFee?: number;
  /** Minimum years of experience (0–80). */
  minExperience?: number;
  /** Maximum years of experience (0–80, must be ≥ `minExperience`). */
  maxExperience?: number;
  /** Minimum average rating (0–5). */
  minRating?: number;
  /** `true` = available doctors only; `false` = unavailable doctors only. */
  available?: boolean;
  page?: number;
  /** 1–50; the backend default is 10. */
  limit?: number;
  sortBy?: DoctorSortField;
  order?: DoctorSortOrder;
}

function clampNumber(value: number, min: number, max?: number): number | undefined {
  if (!Number.isFinite(value)) {
    return undefined;
  }
  const clamped = Math.max(min, value);
  return max !== undefined ? Math.min(clamped, max) : clamped;
}

function addOptionalNumber(
  query: Record<string, string | number | boolean>,
  key: string,
  value: number | undefined,
  min: number,
  max?: number,
): void {
  if (typeof value !== "number") {
    return;
  }
  const safe = clampNumber(value, min, max);
  if (safe !== undefined) {
    query[key] = safe;
  }
}

/**
 * Public `GET /api/v1/doctors` — approved, active doctors only.
 *
 * Supports server-side search, filtering, sorting and pagination using only
 * the parameters accepted by the backend. Uses the shared API client with
 * `skipAuth: true`, so the directory stays public and a `401` never affects an
 * existing session. Empty values are omitted and out-of-range values are
 * clamped or dropped instead of producing a backend validation error.
 */
export async function listPublicDoctors(
  params: ListPublicDoctorsParams = {},
  signal?: AbortSignal,
): Promise<PublicDoctorListResponse> {
  const query: Record<string, string | number | boolean> = {};

  const search = params.search?.trim().slice(0, DOCTOR_LIST_LIMITS.maxSearchLength);
  if (search) {
    query.search = search;
  }

  const specialization = params.specialization
    ?.trim()
    .slice(0, DOCTOR_LIST_LIMITS.maxSpecializationLength);
  if (specialization) {
    query.specialization = specialization;
  }

  const clinicId = params.clinicId?.trim();
  if (clinicId && OBJECT_ID_HEX_PATTERN.test(clinicId)) {
    query.clinicId = clinicId;
  }

  addOptionalNumber(query, "minFee", params.minFee, 0);
  addOptionalNumber(query, "maxFee", params.maxFee, 0);
  addOptionalNumber(
    query,
    "minExperience",
    params.minExperience,
    0,
    DOCTOR_LIST_LIMITS.maxExperienceYears,
  );
  addOptionalNumber(
    query,
    "maxExperience",
    params.maxExperience,
    0,
    DOCTOR_LIST_LIMITS.maxExperienceYears,
  );
  addOptionalNumber(query, "minRating", params.minRating, 0, DOCTOR_LIST_LIMITS.maxRating);

  if (typeof params.available === "boolean") {
    query.available = params.available;
  }

  if (params.sortBy) {
    query.sortBy = params.sortBy;
  }
  if (params.order) {
    query.order = params.order;
  }
  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    query.page = Math.max(1, Math.floor(params.page));
  }
  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    query.limit = Math.min(Math.max(Math.floor(params.limit), 1), DOCTOR_LIST_LIMITS.maxLimit);
  }

  const response = await apiRequest<PublicDoctorListResponse>({
    method: "GET",
    url: DOCTORS_BASE_PATH,
    params: query,
    skipAuth: true,
    signal,
  });

  return response.data;
}

/**
 * Public `GET /api/v1/doctors/:id` — one approved doctor with active clinics.
 * Used by the doctor profile page (`/doctors/[id]`); throws a normalized
 * `ApiError` (404/400) when the doctor is missing or the id is invalid.
 */
export async function getPublicDoctorById(
  doctorId: string,
  signal?: AbortSignal,
): Promise<PublicDoctorSummary> {
  const response = await apiRequest<PublicDoctorDetailResponse>({
    method: "GET",
    url: `${DOCTORS_BASE_PATH}/${encodeURIComponent(doctorId)}`,
    skipAuth: true,
    signal,
  });

  return response.data.doctor;
}

/** Query parameters of `GET /api/v1/doctors/:doctorId/slots`. */
export interface ListPublicDoctorSlotsParams {
  /** 1-based page number. */
  page?: number;
  /** 1–50; the backend default is 20. */
  limit?: number;
  /** Exact UTC calendar day in `YYYY-MM-DD` format. Omit for all upcoming days. */
  date?: string;
}

/** `data` + `meta` payload of `GET /api/v1/doctors/:doctorId/slots`. */
export interface PublicDoctorSlotsResponse {
  slots: PublicDoctorSlot[];
  meta: PaginationMeta;
}

/**
 * Public `GET /api/v1/doctors/:doctorId/slots` — upcoming `"available"` slots
 * for an approved, active doctor, sorted by date and start time (server-side).
 * The backend only returns slots whose status is `"available"` and whose date
 * is today (UTC) or later; `meta.total` is the total number of such slots.
 *
 * Uses the shared API client with `skipAuth: true` so the profile page stays
 * public and a `401` never affects an existing session. Out-of-range paging
 * values are clamped and malformed dates are dropped instead of producing a
 * backend validation error. Throws a normalized `ApiError` (400/404) when the
 * doctor id is invalid or the doctor is not publicly visible.
 */
export async function listPublicDoctorSlots(
  doctorId: string,
  params: ListPublicDoctorSlotsParams = {},
  signal?: AbortSignal,
): Promise<PublicDoctorSlotsResponse> {
  const query: Record<string, string | number> = {};

  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    query.page = Math.max(1, Math.floor(params.page));
  }
  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    query.limit = Math.min(
      Math.max(Math.floor(params.limit), 1),
      DOCTOR_SLOT_LIMITS.maxLimit,
    );
  }

  const date = params.date?.trim();
  if (date && DATE_YMD_PATTERN.test(date)) {
    query.date = date;
  }

  const response = await apiRequest<{ slots: PublicDoctorSlot[] }, PaginationMeta>({
    method: "GET",
    url: `${DOCTORS_BASE_PATH}/${encodeURIComponent(doctorId)}/slots`,
    params: query,
    skipAuth: true,
    signal,
  });

  return { slots: response.data.slots, meta: response.meta };
}

/**
 * Safety cap for a paginated public slot sweep (20 pages × 50 slots = 1,000
 * slots). Keeps a doctor with an unusually large schedule from triggering an
 * unbounded number of requests.
 */
export const PUBLIC_SLOT_SWEEP_MAX_PAGES = 20;

export interface AllPublicDoctorSlotsResult {
  /** Deduplicated slots across every fetched page, in backend order. */
  slots: PublicDoctorSlot[];
  /** Total reported by the backend (`meta.total`) for this query. */
  total: number;
  /**
   * True only when every page was fetched (within the page cap), `meta.total`
   * stayed consistent across pages, and the deduplicated count matches it.
   */
  complete: boolean;
}

/**
 * Loads every page of `GET /api/v1/doctors/:doctorId/slots` for an optional
 * exact UTC date (`YYYY-MM-DD`).
 *
 * The backend paginates at a maximum of 50 slots per page and has no separate
 * "available dates" endpoint, so the booking flow sweeps the pages to derive
 * real availability for the date picker. Pass `date` to fetch only that UTC
 * calendar day. Uses the shared public client (`skipAuth: true`).
 */
export async function fetchAllPublicDoctorSlots(
  doctorId: string,
  params: { date?: string } = {},
  signal?: AbortSignal,
): Promise<AllPublicDoctorSlotsResult> {
  const first = await listPublicDoctorSlots(
    doctorId,
    { page: 1, limit: DOCTOR_SLOT_LIMITS.maxLimit, date: params.date },
    signal,
  );

  const total = first.meta.total;
  const totalPages = Math.max(1, first.meta.totalPages);
  const pagesToFetch = Math.min(totalPages, PUBLIC_SLOT_SWEEP_MAX_PAGES);
  const records: PublicDoctorSlot[] = [...first.slots];
  let totalsAreConsistent = true;
  let fetchedPages = 1;

  for (let page = 2; page <= pagesToFetch; page += 1) {
    signal?.throwIfAborted();

    const next = await listPublicDoctorSlots(
      doctorId,
      { page, limit: DOCTOR_SLOT_LIMITS.maxLimit, date: params.date },
      signal,
    );
    if (next.meta.total !== total) {
      totalsAreConsistent = false;
    }
    records.push(...next.slots);
    fetchedPages = page;
  }

  // Deduplicate by slot id in case a slot moves between pages mid-sweep.
  const byId = new Map<string, PublicDoctorSlot>();
  for (const slot of records) {
    if (!byId.has(slot.id)) {
      byId.set(slot.id, slot);
    }
  }
  const slots = [...byId.values()];
  const reachedLastPage = fetchedPages >= totalPages;

  return {
    slots,
    total,
    complete: reachedLastPage && totalsAreConsistent && slots.length === total,
  };
}
