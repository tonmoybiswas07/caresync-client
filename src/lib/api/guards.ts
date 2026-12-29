import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse } from "@/types/api";

/** Type guard for plain JSON objects. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks the CareSync success envelope: `{ success: true, message, data, meta }`. */
export function isApiSuccessResponse<TData = unknown, TMeta = unknown>(
  value: unknown,
): value is ApiSuccessResponse<TData, TMeta> {
  return (
    isRecord(value) &&
    value.success === true &&
    typeof value.message === "string" &&
    "data" in value
  );
}

/** Checks the CareSync error envelope: `{ success: false, message, errors }`. */
export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return isRecord(value) && value.success === false && typeof value.message === "string";
}

/**
 * Copies only the documented error-detail fields so unexpected or sensitive
 * properties from a response body never leak into UI state.
 */
export function toApiErrorDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const details: ApiErrorDetail[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.message !== "string") {
      continue;
    }

    details.push({
      ...(typeof item.field === "string" && item.field.length > 0 ? { field: item.field } : {}),
      ...(typeof item.code === "string" && item.code.length > 0 ? { code: item.code } : {}),
      message: item.message,
    });
  }
  return details;
}
