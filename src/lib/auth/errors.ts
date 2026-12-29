import { isApiError } from "@/lib/api/errors";
import type { AuthErrorState } from "@/types/auth";

export type AuthErrorContext = "login" | "register" | "session";

/**
 * Safe, user-facing error thrown by `AuthProvider` actions.
 *
 * UI code can display `error.message` and `error.feedback.fieldErrors` without
 * ever touching raw Axios/server error payloads. The normalized API error is
 * retained only as the non-enumerable standard `cause` for diagnostics.
 */
export class AuthRequestError extends Error {
  readonly feedback: AuthErrorState;

  constructor(feedback: AuthErrorState, cause?: unknown) {
    super(feedback.message, cause !== undefined ? { cause } : undefined);
    this.name = "AuthRequestError";
    this.feedback = feedback;
  }
}

export const SESSION_EXPIRED_MESSAGE = "Your session has expired. Please sign in again.";

const GENERIC_ERROR_MESSAGE = "We couldn't complete that request. Please try again.";
const NETWORK_ERROR_MESSAGE = "Unable to reach CareSync. Check your connection and try again.";
const TIMEOUT_ERROR_MESSAGE = "The request timed out. Please try again.";
const SERVER_ERROR_MESSAGE = "CareSync is having trouble right now. Please try again shortly.";
const RATE_LIMIT_ERROR_MESSAGE = "Too many attempts. Please wait a moment and try again.";
const VALIDATION_ERROR_MESSAGE = "Please check the highlighted fields and try again.";

function emptyFeedback(message: string, status: number | null = null, code: string | null = null): AuthErrorState {
  return { message, fieldErrors: {}, status, code };
}

/** Static message for a 401 raised by `GET /auth/me` / session restoration. */
export function createSessionExpiredFeedback(): AuthErrorState {
  return emptyFeedback(SESSION_EXPIRED_MESSAGE, 401, "SESSION_EXPIRED");
}

function sanitizeFieldErrors(
  fieldErrors: Partial<Record<string, string>>,
): Partial<Record<string, string>> {
  const sanitized: Partial<Record<string, string>> = {};

  for (const [field, rawMessage] of Object.entries(fieldErrors)) {
    if (typeof rawMessage !== "string") {
      continue;
    }
    const message = rawMessage.trim();
    if (message.length > 0) {
      sanitized[field] = message.slice(0, 160);
    }
  }

  return sanitized;
}

function validationFeedback(context: AuthErrorContext, base: AuthErrorState): AuthErrorState {
  return {
    ...base,
    message:
      context === "login"
        ? "Please check your email and password and try again."
        : VALIDATION_ERROR_MESSAGE,
  };
}

/**
 * Maps any thrown value into user-safe authentication feedback.
 *
 * General server messages, stack traces, and unexpected error strings are
 * never copied into the result. Only status-aware copy and backend field-level
 * validation messages (for 400/409/422 responses) are exposed for forms.
 */
export function toAuthErrorFeedback(
  error: unknown,
  context: AuthErrorContext,
): AuthErrorState {
  if (!isApiError(error)) {
    return emptyFeedback(GENERIC_ERROR_MESSAGE);
  }

  const status = error.status;
  const code = error.code;

  if (error.kind === "timeout") {
    return emptyFeedback(TIMEOUT_ERROR_MESSAGE, null, "REQUEST_TIMEOUT");
  }
  if (error.kind === "network") {
    return emptyFeedback(NETWORK_ERROR_MESSAGE, null, "NETWORK_ERROR");
  }
  if (error.kind === "server" || (status !== null && status >= 500)) {
    return emptyFeedback(SERVER_ERROR_MESSAGE, status, code);
  }

  if (status === null) {
    return emptyFeedback(GENERIC_ERROR_MESSAGE);
  }

  switch (status) {
    case 401: {
      if (context === "session") {
        return createSessionExpiredFeedback();
      }
      if (context === "login") {
        return emptyFeedback("Invalid email or password.", status, code);
      }
      return emptyFeedback("Please sign in to continue.", status, code);
    }
    case 403: {
      if (context === "login") {
        return emptyFeedback(
          "This account is inactive or suspended. Please contact support for help.",
          status,
          code,
        );
      }
      if (context === "session") {
        return emptyFeedback(
          "Your account no longer has access to this session. Please sign in again.",
          status,
          code,
        );
      }
      return emptyFeedback("You do not have permission to complete this action.", status, code);
    }
    case 400:
    case 422: {
      const fieldErrors = context === "session" ? {} : sanitizeFieldErrors(error.fieldErrors);
      return validationFeedback(context, {
        message: "",
        fieldErrors,
        status,
        code,
      });
    }
    case 409: {
      if (context === "register" && code === "EMAIL_ALREADY_EXISTS") {
        const message = "An account with this email already exists.";
        return {
          message,
          fieldErrors: { email: message },
          status,
          code,
        };
      }
      return emptyFeedback("This request conflicts with an existing account.", status, code);
    }
    case 429:
      return emptyFeedback(RATE_LIMIT_ERROR_MESSAGE, status, code);
    default:
      return emptyFeedback(GENERIC_ERROR_MESSAGE, status, code);
  }
}
