import { ROUTES } from "@/constants/routes";

/**
 * Query parameters supported by the public doctor search API
 * (`GET /api/v1/doctors`, see `server/src/modules/doctor/doctor.validation.ts`).
 * The homepage search and the future `/doctors` listing share these names, so
 * a search URL is directly usable by the listing page.
 */
export const DOCTOR_QUERY_PARAMS = {
  search: "search",
  specialization: "specialization",
} as const;

/** Maximum lengths enforced by the backend for each search parameter. */
export const DOCTOR_SEARCH_LIMITS = {
  search: 100,
  specialization: 120,
} as const;

export interface DoctorSearchCriteria {
  /** Doctor name, professional title, or specialization text. */
  search?: string | null;
  /** Specialty / specialization name, matched case-insensitively. */
  specialization?: string | null;
}

/**
 * Builds the doctor listing URL for the given search criteria.
 *
 * Empty or whitespace-only values are omitted and values are trimmed and
 * capped to the backend limits, so the result is either `/doctors` or
 * `/doctors?search=…&specialization=…`.
 */
export function buildDoctorsHref(criteria: DoctorSearchCriteria = {}): string {
  const params = new URLSearchParams();

  const search = criteria.search?.trim();
  if (search) {
    params.set(DOCTOR_QUERY_PARAMS.search, search.slice(0, DOCTOR_SEARCH_LIMITS.search));
  }

  const specialization = criteria.specialization?.trim();
  if (specialization) {
    params.set(
      DOCTOR_QUERY_PARAMS.specialization,
      specialization.slice(0, DOCTOR_SEARCH_LIMITS.specialization),
    );
  }

  const query = params.toString();
  return query ? `${ROUTES.doctors}?${query}` : ROUTES.doctors;
}

/** Builds the public doctor profile URL (`/doctors/:id`). */
export function buildDoctorProfileHref(doctorId: string): string {
  return `${ROUTES.doctors}/${encodeURIComponent(doctorId)}`;
}
