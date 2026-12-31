import { ROUTES } from "@/constants/routes";
import {
  DOCTOR_SORT_FIELDS,
  DOCTOR_SORT_ORDERS,
  type DoctorSortField,
  type DoctorSortOrder,
} from "@/services/doctor.service";

/**
 * Query parameters supported by the public doctor search API
 * (`GET /api/v1/doctors`, see `server/src/modules/doctor/doctor.validation.ts`).
 * The homepage search and the `/doctors` directory share these names, so a
 * search URL is directly usable by the listing page.
 */
export const DOCTOR_QUERY_PARAMS = {
  search: "search",
  specialization: "specialization",
  clinicId: "clinicId",
  minFee: "minFee",
  maxFee: "maxFee",
  minExperience: "minExperience",
  maxExperience: "maxExperience",
  minRating: "minRating",
  available: "available",
  sortBy: "sortBy",
  order: "order",
  page: "page",
} as const;

/** Maximum lengths / ranges enforced by the backend for search and filters. */
export const DOCTOR_SEARCH_LIMITS = {
  search: 100,
  specialization: 120,
  maxExperienceYears: 80,
  maxRating: 5,
} as const;

export const DEFAULT_DOCTOR_SORT: DoctorSortField = "rating";
export const DEFAULT_DOCTOR_ORDER: DoctorSortOrder = "desc";
export const DEFAULT_DOCTORS_PAGE = 1;

/** Cards shown per page in the public directory (backend limit allows 1–50). */
export const DOCTORS_PAGE_SIZE = 9;

/** Delay before a typed search is reflected in the URL and fetched. */
export const DOCTOR_SEARCH_DEBOUNCE_MS = 400;

/** MongoDB ObjectId hex format required by `clinicId`. */
const OBJECT_ID_HEX_PATTERN = /^[0-9a-fA-F]{24}$/;
/** Same non-negative decimal shape accepted by the backend query validation. */
const NON_NEGATIVE_DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;

/** Normalized `/doctors` query state. Always safe to send to the API. */
export interface DoctorsListingQuery {
  /** Matches doctor name, professional title or specialization (≤ 100 chars). */
  search?: string;
  /** Case-insensitive specialization match (≤ 120 chars). */
  specialization?: string;
  /** Active clinic ObjectId. */
  clinicId?: string;
  minFee?: number;
  maxFee?: number;
  minExperience?: number;
  maxExperience?: number;
  minRating?: number;
  available?: boolean;
  sortBy: DoctorSortField;
  order: DoctorSortOrder;
  page: number;
}

/** Partial input accepted by `buildDoctorsHref`. */
export type DoctorSearchCriteria = Partial<DoctorsListingQuery>;

/** Query parameters of `GET /doctors` that narrow the result set. */
export type DoctorFilterValues = Pick<
  DoctorsListingQuery,
  | "specialization"
  | "clinicId"
  | "minFee"
  | "maxFee"
  | "minExperience"
  | "maxExperience"
  | "minRating"
  | "available"
>;

/** The backend's default order for each sort field. */
export function getDefaultOrderForSort(sortBy: DoctorSortField): DoctorSortOrder {
  return sortBy === "fee" || sortBy === "name" ? "asc" : "desc";
}

function isSortField(value: unknown): value is DoctorSortField {
  return (
    typeof value === "string" &&
    (DOCTOR_SORT_FIELDS as readonly string[]).includes(value)
  );
}

function isSortOrder(value: unknown): value is DoctorSortOrder {
  return (
    typeof value === "string" &&
    (DOCTOR_SORT_ORDERS as readonly string[]).includes(value)
  );
}

function normalizeText(value: string | null | undefined, maxLength: number): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : undefined;
}

function normalizeNonNegativeNumber(
  value: number | null | undefined,
  max?: number,
): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  if (max !== undefined && value > max) {
    return undefined;
  }
  return value;
}

function parseNonNegativeNumber(raw: string | null, max?: number): number | undefined {
  if (raw === null) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!NON_NEGATIVE_DECIMAL_PATTERN.test(trimmed)) {
    return undefined;
  }
  return normalizeNonNegativeNumber(Number(trimmed), max);
}

function parseAvailable(raw: string | null): boolean | undefined {
  if (raw === "true") {
    return true;
  }
  if (raw === "false") {
    return false;
  }
  return undefined;
}

function parsePositivePage(raw: string | null): number {
  if (raw === null) {
    return DEFAULT_DOCTORS_PAGE;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return DEFAULT_DOCTORS_PAGE;
  }
  const value = Number(trimmed);
  return Number.isSafeInteger(value) && value >= 1 ? value : DEFAULT_DOCTORS_PAGE;
}

/**
 * Validates a min/max pair. If either bound is invalid or min > max, both are
 * dropped so a malformed URL can never produce a backend 400 response.
 */
function normalizeRange(
  min: number | undefined,
  max: number | undefined,
): { min?: number; max?: number } {
  if (min === undefined && max === undefined) {
    return {};
  }
  if (min !== undefined && max !== undefined && min > max) {
    return {};
  }
  return {
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
  };
}

/**
 * Builds the doctor directory URL for the given criteria.
 *
 * Empty values and values outside backend limits are omitted, the default sort
 * (`sortBy=rating&order=desc`) and first page are left implicit, and all
 * remaining values are trimmed/capped so the result is always a valid
 * `/doctors` URL. The homepage search, specialty cards and directory filters
 * all use this single serializer.
 */
export function buildDoctorsHref(criteria: DoctorSearchCriteria = {}): string {
  const params = new URLSearchParams();

  const search = normalizeText(criteria.search, DOCTOR_SEARCH_LIMITS.search);
  if (search) {
    params.set(DOCTOR_QUERY_PARAMS.search, search);
  }

  const specialization = normalizeText(
    criteria.specialization,
    DOCTOR_SEARCH_LIMITS.specialization,
  );
  if (specialization) {
    params.set(DOCTOR_QUERY_PARAMS.specialization, specialization);
  }

  const clinicId = criteria.clinicId?.trim();
  if (clinicId && OBJECT_ID_HEX_PATTERN.test(clinicId)) {
    params.set(DOCTOR_QUERY_PARAMS.clinicId, clinicId);
  }

  const feeRange = normalizeRange(
    normalizeNonNegativeNumber(criteria.minFee),
    normalizeNonNegativeNumber(criteria.maxFee),
  );
  if (feeRange.min !== undefined) {
    params.set(DOCTOR_QUERY_PARAMS.minFee, String(feeRange.min));
  }
  if (feeRange.max !== undefined) {
    params.set(DOCTOR_QUERY_PARAMS.maxFee, String(feeRange.max));
  }

  const experienceRange = normalizeRange(
    normalizeNonNegativeNumber(criteria.minExperience, DOCTOR_SEARCH_LIMITS.maxExperienceYears),
    normalizeNonNegativeNumber(criteria.maxExperience, DOCTOR_SEARCH_LIMITS.maxExperienceYears),
  );
  if (experienceRange.min !== undefined) {
    params.set(DOCTOR_QUERY_PARAMS.minExperience, String(experienceRange.min));
  }
  if (experienceRange.max !== undefined) {
    params.set(DOCTOR_QUERY_PARAMS.maxExperience, String(experienceRange.max));
  }

  const minRating = normalizeNonNegativeNumber(criteria.minRating, DOCTOR_SEARCH_LIMITS.maxRating);
  if (minRating !== undefined && minRating > 0) {
    params.set(DOCTOR_QUERY_PARAMS.minRating, String(minRating));
  }

  if (typeof criteria.available === "boolean") {
    params.set(DOCTOR_QUERY_PARAMS.available, String(criteria.available));
  }

  const sortBy = isSortField(criteria.sortBy) ? criteria.sortBy : DEFAULT_DOCTOR_SORT;
  const order = isSortOrder(criteria.order) ? criteria.order : getDefaultOrderForSort(sortBy);
  if (sortBy !== DEFAULT_DOCTOR_SORT || order !== DEFAULT_DOCTOR_ORDER) {
    params.set(DOCTOR_QUERY_PARAMS.sortBy, sortBy);
    params.set(DOCTOR_QUERY_PARAMS.order, order);
  }

  const page =
    typeof criteria.page === "number" && Number.isFinite(criteria.page)
      ? Math.max(DEFAULT_DOCTORS_PAGE, Math.floor(criteria.page))
      : DEFAULT_DOCTORS_PAGE;
  if (page > DEFAULT_DOCTORS_PAGE) {
    params.set(DOCTOR_QUERY_PARAMS.page, String(page));
  }

  const query = params.toString();
  return query ? `${ROUTES.doctors}?${query}` : ROUTES.doctors;
}

/**
 * Parses URL search parameters into normalized directory state. Unknown or
 * invalid values are ignored rather than forwarded to the API. Direct links,
 * browser refresh, and back/forward navigation all flow through this parser.
 */
export function parseDoctorsSearchParams(
  params: Pick<URLSearchParams, "get">,
): DoctorsListingQuery {
  const search = normalizeText(
    params.get(DOCTOR_QUERY_PARAMS.search),
    DOCTOR_SEARCH_LIMITS.search,
  );
  const specialization = normalizeText(
    params.get(DOCTOR_QUERY_PARAMS.specialization),
    DOCTOR_SEARCH_LIMITS.specialization,
  );

  const rawClinicId = params.get(DOCTOR_QUERY_PARAMS.clinicId)?.trim();
  const clinicId = rawClinicId && OBJECT_ID_HEX_PATTERN.test(rawClinicId) ? rawClinicId : undefined;

  const feeRange = normalizeRange(
    parseNonNegativeNumber(params.get(DOCTOR_QUERY_PARAMS.minFee)),
    parseNonNegativeNumber(params.get(DOCTOR_QUERY_PARAMS.maxFee)),
  );

  const experienceRange = normalizeRange(
    parseNonNegativeNumber(
      params.get(DOCTOR_QUERY_PARAMS.minExperience),
      DOCTOR_SEARCH_LIMITS.maxExperienceYears,
    ),
    parseNonNegativeNumber(
      params.get(DOCTOR_QUERY_PARAMS.maxExperience),
      DOCTOR_SEARCH_LIMITS.maxExperienceYears,
    ),
  );

  const parsedMinRating = parseNonNegativeNumber(
    params.get(DOCTOR_QUERY_PARAMS.minRating),
    DOCTOR_SEARCH_LIMITS.maxRating,
  );
  const minRating = parsedMinRating !== undefined && parsedMinRating > 0 ? parsedMinRating : undefined;

  const available = parseAvailable(params.get(DOCTOR_QUERY_PARAMS.available));

  const rawSortBy = params.get(DOCTOR_QUERY_PARAMS.sortBy);
  const sortBy = isSortField(rawSortBy) ? rawSortBy : DEFAULT_DOCTOR_SORT;
  const rawOrder = params.get(DOCTOR_QUERY_PARAMS.order);
  const order = isSortOrder(rawOrder) ? rawOrder : getDefaultOrderForSort(sortBy);

  return {
    ...(search ? { search } : {}),
    ...(specialization ? { specialization } : {}),
    ...(clinicId ? { clinicId } : {}),
    ...(feeRange.min !== undefined ? { minFee: feeRange.min } : {}),
    ...(feeRange.max !== undefined ? { maxFee: feeRange.max } : {}),
    ...(experienceRange.min !== undefined ? { minExperience: experienceRange.min } : {}),
    ...(experienceRange.max !== undefined ? { maxExperience: experienceRange.max } : {}),
    ...(minRating !== undefined ? { minRating } : {}),
    ...(available !== undefined ? { available } : {}),
    sortBy,
    order,
    page: parsePositivePage(params.get(DOCTOR_QUERY_PARAMS.page)),
  };
}

/** True when any narrowing filter other than `search`, sort or page is set. */
export function hasActiveDoctorFilters(
  query: Pick<
    DoctorSearchCriteria,
    | "specialization"
    | "clinicId"
    | "minFee"
    | "maxFee"
    | "minExperience"
    | "maxExperience"
    | "minRating"
    | "available"
  >,
): boolean {
  return countActiveDoctorFilters(query) > 0;
}

/** Number of active filter groups (search, sort and page are excluded). */
export function countActiveDoctorFilters(
  query: Pick<
    DoctorSearchCriteria,
    | "specialization"
    | "clinicId"
    | "minFee"
    | "maxFee"
    | "minExperience"
    | "maxExperience"
    | "minRating"
    | "available"
  >,
): number {
  let count = 0;
  if (query.specialization?.trim()) count += 1;
  if (query.clinicId?.trim()) count += 1;
  if (query.minFee !== undefined || query.maxFee !== undefined) count += 1;
  if (query.minExperience !== undefined || query.maxExperience !== undefined) count += 1;
  if (query.minRating !== undefined) count += 1;
  if (typeof query.available === "boolean") count += 1;
  return count;
}

/** True when a search term or any filter narrows the directory. */
export function hasDoctorSearchCriteria(
  query: Pick<
    DoctorSearchCriteria,
    | "search"
    | "specialization"
    | "clinicId"
    | "minFee"
    | "maxFee"
    | "minExperience"
    | "maxExperience"
    | "minRating"
    | "available"
  >,
): boolean {
  return Boolean(query.search?.trim()) || hasActiveDoctorFilters(query);
}

/** Extracts only the filter fields from a normalized directory query. */
export function getDoctorFilterValues(query: DoctorsListingQuery): DoctorFilterValues {
  return {
    ...(query.specialization ? { specialization: query.specialization } : {}),
    ...(query.clinicId ? { clinicId: query.clinicId } : {}),
    ...(query.minFee !== undefined ? { minFee: query.minFee } : {}),
    ...(query.maxFee !== undefined ? { maxFee: query.maxFee } : {}),
    ...(query.minExperience !== undefined ? { minExperience: query.minExperience } : {}),
    ...(query.maxExperience !== undefined ? { maxExperience: query.maxExperience } : {}),
    ...(query.minRating !== undefined ? { minRating: query.minRating } : {}),
    ...(typeof query.available === "boolean" ? { available: query.available } : {}),
  };
}

/** Builds the public doctor profile URL (`/doctors/:id`). */
export function buildDoctorProfileHref(doctorId: string): string {
  return `${ROUTES.doctors}/${encodeURIComponent(doctorId)}`;
}
