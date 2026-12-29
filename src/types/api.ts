/**
 * Shapes of the CareSync API v1 response envelopes.
 * Mirrors `server/src/utils/api-response.ts`.
 */

export interface ApiErrorDetail {
  field?: string;
  code?: string;
  message: string;
}

export interface ApiSuccessResponse<TData, TMeta = null> {
  success: true;
  message: string;
  data: TData;
  meta: TMeta;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ApiErrorDetail[];
  /** Present on a few error responses such as the health check when the database is down. */
  data?: unknown;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
