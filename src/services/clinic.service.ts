import { apiRequest } from "@/lib/api/client";
import type { ClinicListResponse } from "@/types/clinic";

const CLINICS_BASE_PATH = "/clinics";

/** Backend limits for `GET /clinics` (`limit` 1–100, `search` ≤ 100 chars). */
export const CLINIC_LIST_LIMITS = {
  maxLimit: 100,
  maxSearchLength: 100,
  maxCityLength: 100,
} as const;

export interface ListPublicClinicsParams {
  page?: number;
  /** 1–100; the backend default is 20. */
  limit?: number;
  /** Matches clinic name, address, city, state or country (≤ 100 chars). */
  search?: string;
  /** Case-insensitive exact city match (≤ 100 chars). */
  city?: string;
}

/**
 * Public `GET /api/v1/clinics` — active clinics only. Uses the shared API
 * client with `skipAuth: true`; no token is attached and a `401` never ends an
 * existing session.
 */
export async function listPublicClinics(
  params: ListPublicClinicsParams = {},
  signal?: AbortSignal,
): Promise<ClinicListResponse> {
  const query: Record<string, string | number> = {
    page:
      typeof params.page === "number" && Number.isFinite(params.page)
        ? Math.max(1, Math.floor(params.page))
        : 1,
    limit: Math.min(
      Math.max(
        typeof params.limit === "number" && Number.isFinite(params.limit)
          ? Math.floor(params.limit)
          : 20,
        1,
      ),
      CLINIC_LIST_LIMITS.maxLimit,
    ),
  };

  const search = params.search?.trim().slice(0, CLINIC_LIST_LIMITS.maxSearchLength);
  if (search) {
    query.search = search;
  }

  const city = params.city?.trim().slice(0, CLINIC_LIST_LIMITS.maxCityLength);
  if (city) {
    query.city = city;
  }

  const response = await apiRequest<ClinicListResponse>({
    method: "GET",
    url: CLINICS_BASE_PATH,
    params: query,
    skipAuth: true,
    signal,
  });

  return response.data;
}
