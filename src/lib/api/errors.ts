import axios from "axios";
import type { ApiErrorDetail } from "@/types/api";
import { isApiErrorResponse, isRecord, toApiErrorDetails } from "./guards";

export type ApiErrorKind = "network" | "timeout" | "canceled" | "client" | "server" | "unknown";

export interface ApiErrorInit {
  message: string;
  /** HTTP status code, or `null` when no response was received. */
  status?: number | null;
  /** Machine-readable code from the API (`errors[0].code`) or a client-side code. */
  code?: string;
  kind?: ApiErrorKind;
  details?: ApiErrorDetail[];
  isRetryable?: boolean;
  cause?: unknown;
}

/**
 * Normalized error thrown by the CareSync API client.
 *
 * Every failed request becomes an `ApiError` with a user-safe message, an
 * optional HTTP status, field-level details, and helper getters so UI code
 * never has to inspect Axios internals.
 */
export class ApiError extends Error {
  readonly status: number | null;
  readonly code: string;
  readonly kind: ApiErrorKind;
  readonly details: ApiErrorDetail[];
  readonly isRetryable: boolean;

  constructor(init: ApiErrorInit) {
    super(init.message, init.cause !== undefined ? { cause: init.cause } : undefined);
    this.name = "ApiError";
    this.status = init.status ?? null;
    this.code = init.code ?? "API_ERROR";
    this.kind = init.kind ?? "unknown";
    this.details = init.details ?? [];
    this.isRetryable = init.isRetryable ?? false;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }

  get isValidationError(): boolean {
    return this.status === 400 || this.status === 422;
  }

  get isServerError(): boolean {
    return this.status !== null && this.status >= 500;
  }

  /** First error message per field, ready for form error mapping. */
  get fieldErrors(): Partial<Record<string, string>> {
    const fieldErrors: Record<string, string> = {};
    for (const detail of this.details) {
      if (detail.field && !(detail.field in fieldErrors)) {
        fieldErrors[detail.field] = detail.message;
      }
    }
    return fieldErrors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const DEFAULT_CLIENT_ERROR_MESSAGE = "The request could not be completed. Please try again.";
const DEFAULT_SERVER_ERROR_MESSAGE =
  "The CareSync server ran into a problem. Please try again shortly.";
const NETWORK_ERROR_MESSAGE =
  "Unable to reach the CareSync API. Check your connection or make sure the backend server is running.";
const TIMEOUT_ERROR_MESSAGE = "The request timed out. Please check your connection and try again.";
const CANCELED_ERROR_MESSAGE = "The request was canceled.";
const UNKNOWN_ERROR_MESSAGE = "An unexpected error occurred. Please try again.";

/** Safe fallback copy per HTTP status, used when the response has no envelope message. */
const STATUS_FALLBACK_MESSAGES: Readonly<Record<number, string>> = {
  400: "The request could not be processed. Please check the information you provided.",
  401: "Your session has expired or you are not signed in. Please sign in again.",
  403: "You do not have permission to access this resource.",
  404: "The requested resource could not be found.",
  408: "The request timed out. Please try again.",
  409: "This request conflicts with an existing record.",
  422: "Some of the submitted details are invalid. Please review them and try again.",
  429: "Too many requests. Please wait a moment and try again.",
  500: DEFAULT_SERVER_ERROR_MESSAGE,
  502: "The CareSync server is temporarily unavailable. Please try again shortly.",
  503: "The CareSync service is temporarily unavailable. Please try again shortly.",
  504: "The CareSync server took too long to respond. Please try again shortly.",
};

function fallbackMessageForStatus(status: number): string {
  return (
    STATUS_FALLBACK_MESSAGES[status] ??
    (status >= 500 ? DEFAULT_SERVER_ERROR_MESSAGE : DEFAULT_CLIENT_ERROR_MESSAGE)
  );
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

/**
 * Converts any thrown value into an `ApiError`.
 *
 * Handled cases:
 * - 4xx / 5xx responses using the CareSync error envelope (`success: false`)
 * - bare `{ message }` bodies from proxies, with status-based fallbacks otherwise
 * - request timeouts
 * - network failures (no response)
 * - canceled requests
 */
export function normalizeApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }

  if (axios.isCancel(error)) {
    return new ApiError({
      message: CANCELED_ERROR_MESSAGE,
      code: "REQUEST_CANCELED",
      kind: "canceled",
    });
  }

  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return new ApiError({
        message: TIMEOUT_ERROR_MESSAGE,
        code: "REQUEST_TIMEOUT",
        kind: "timeout",
        isRetryable: true,
        cause: error,
      });
    }

    const response = error.response;
    if (!response) {
      return new ApiError({
        message: NETWORK_ERROR_MESSAGE,
        code: "NETWORK_ERROR",
        kind: "network",
        isRetryable: true,
        cause: error,
      });
    }

    const { status } = response;
    const data: unknown = response.data;
    const kind: ApiErrorKind = status >= 500 ? "server" : status >= 400 ? "client" : "unknown";
    const isRetryable = isRetryableStatus(status);
    const fallbackMessage = fallbackMessageForStatus(status);

    if (isApiErrorResponse(data)) {
      const details = toApiErrorDetails(data.errors);
      const serverMessage = data.message.trim();
      return new ApiError({
        message: serverMessage.length > 0 ? serverMessage : fallbackMessage,
        status,
        code: details[0]?.code ?? `HTTP_${status}`,
        kind,
        details,
        isRetryable,
        cause: error,
      });
    }

    // Some proxies or gateways return a bare `{ message }` body instead of the CareSync envelope.
    if (isRecord(data) && typeof data.message === "string" && data.message.trim().length > 0) {
      return new ApiError({
        message: data.message.trim(),
        status,
        code: `HTTP_${status}`,
        kind,
        isRetryable,
        cause: error,
      });
    }

    return new ApiError({
      message: fallbackMessage,
      status,
      code: `HTTP_${status}`,
      kind,
      isRetryable,
      cause: error,
    });
  }

  return new ApiError({
    message: UNKNOWN_ERROR_MESSAGE,
    code: "UNKNOWN_ERROR",
    kind: "unknown",
    cause: error,
  });
}

/** Returns a user-safe message for any error value. */
export function getApiErrorMessage(
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again.",
): string {
  return isApiError(error) ? error.message : fallbackMessage;
}
