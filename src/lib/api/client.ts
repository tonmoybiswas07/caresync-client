import axios, { type AxiosRequestConfig } from "axios";
import { env } from "@/config/env";
import { clearAccessToken, getAccessToken, notifySessionExpired } from "@/lib/auth/session";
import type { ApiSuccessResponse } from "@/types/api";
import { ApiError, isApiError, normalizeApiError } from "./errors";
import { isApiSuccessResponse } from "./guards";

declare module "axios" {
  export interface AxiosRequestConfig {
    /**
     * When true, the bearer token is not attached and a 401 response does not
     * clear the current session. Use for login/register and public probes.
     */
    skipAuth?: boolean;
  }
}

/**
 * Shared Axios instance for the CareSync API.
 *
 * - Base URL comes from `NEXT_PUBLIC_API_BASE_URL` (defaults to the local API: http://localhost:5001/api/v1).
 * - JSON request/response handling with a 15 second timeout.
 * - No automatic retries: callers decide when a retry is appropriate.
 * - Nothing is logged to the console, so tokens and payloads are never leaked.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeoutMs,
  withCredentials: false,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (!config.skipAuth) {
    const accessToken = getAccessToken();
    if (accessToken) {
      config.headers.set("Authorization", `Bearer ${accessToken}`);
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const payload: unknown = response.data;
    if (isApiSuccessResponse(payload)) {
      return response;
    }

    return Promise.reject(
      new ApiError({
        message: "The CareSync API returned an unexpected response.",
        status: response.status,
        code: "INVALID_RESPONSE",
        kind: "server",
      }),
    );
  },
  (error: unknown) => {
    // Expired session: clear the token only for authenticated requests (not `skipAuth`).
    // `clearAccessToken()` returns true only when a token existed, which prevents
    // duplicate session-expired notifications from concurrent 401 responses.
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config?.skipAuth !== true
    ) {
      if (clearAccessToken()) {
        notifySessionExpired();
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);

/**
 * Sends a request through the shared client and returns the CareSync API envelope.
 * Throws a normalized `ApiError` for every failure (HTTP error, timeout, network, cancel).
 */
export async function apiRequest<TData, TMeta = null>(
  config: AxiosRequestConfig,
): Promise<ApiSuccessResponse<TData, TMeta>> {
  try {
    const response = await apiClient.request<ApiSuccessResponse<TData, TMeta>>(config);
    return response.data;
  } catch (error) {
    throw isApiError(error) ? error : normalizeApiError(error);
  }
}
