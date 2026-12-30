import { apiRequest } from "@/lib/api/client";
import type { DepartmentListResponse } from "@/types/department";

const DEPARTMENTS_BASE_PATH = "/departments";

/** Backend limits for `GET /departments` (`limit` must be between 1 and 100). */
export const DEPARTMENT_LIST_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
} as const;

export interface ListDepartmentsParams {
  page?: number;
  /** 1–100; the backend default is 20. */
  limit?: number;
  /** Optional name search (case-insensitive). */
  search?: string;
}

/**
 * Public `GET /api/v1/departments` — active departments ordered by the API's
 * default display order. Uses the shared API client with `skipAuth: true`;
 * no bearer token is attached and a `401` never ends an existing session.
 */
export async function listDepartments(
  params: ListDepartmentsParams = {},
  signal?: AbortSignal,
): Promise<DepartmentListResponse> {
  const query: Record<string, string | number> = {
    page: params.page ?? DEPARTMENT_LIST_DEFAULTS.page,
    limit: Math.min(
      Math.max(params.limit ?? DEPARTMENT_LIST_DEFAULTS.limit, 1),
      DEPARTMENT_LIST_DEFAULTS.maxLimit,
    ),
  };

  const search = params.search?.trim();
  if (search) {
    query.search = search;
  }

  const response = await apiRequest<DepartmentListResponse>({
    method: "GET",
    url: DEPARTMENTS_BASE_PATH,
    params: query,
    skipAuth: true,
    signal,
  });

  return response.data;
}
