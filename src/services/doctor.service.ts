import { apiRequest } from "@/lib/api/client";
import type { PublicDoctorSummary } from "@/types/doctor";

const DOCTORS_BASE_PATH = "/doctors";

/** Sort fields accepted by `GET /doctors` (`doctor.validation.ts`). */
export const DOCTOR_SORT_FIELDS = ["rating", "experience", "fee", "name"] as const;
export type DoctorSortField = (typeof DOCTOR_SORT_FIELDS)[number];

export type DoctorSortOrder = "asc" | "desc";

/** Backend limits for `GET /doctors` (`page` ≥ 1, `limit` 1–50). */
export const DOCTOR_LIST_LIMITS = {
  maxLimit: 50,
  maxSearchLength: 100,
  maxSpecializationLength: 120,
} as const;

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

export interface ListPublicDoctorsParams {
  /** Matches doctor name, professional title or specialization (≤ 100 chars). */
  search?: string;
  /** Case-insensitive specialization match (≤ 120 chars). */
  specialization?: string;
  page?: number;
  /** 1–50; the backend default is 10. */
  limit?: number;
  sortBy?: DoctorSortField;
  order?: DoctorSortOrder;
}

/**
 * Public `GET /api/v1/doctors` — approved, active doctors only. Uses the shared
 * API client with `skipAuth: true`. Only query parameters supported by the
 * backend are sent; empty values are omitted.
 */
export async function listPublicDoctors(
  params: ListPublicDoctorsParams = {},
  signal?: AbortSignal,
): Promise<PublicDoctorListResponse> {
  const query: Record<string, string | number> = {};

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
