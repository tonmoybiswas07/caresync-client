import { apiRequest } from "@/lib/api/client";
import type {
  AuthenticationResponse,
  CurrentUserResponse,
  LoginRequest,
  LogoutResponse,
  RegisterRequest,
  RegisterResponse,
  User,
} from "@/types/auth";

const AUTH_BASE_PATH = "/auth";

/**
 * Centralized CareSync authentication API service.
 *
 * Every function uses the shared Axios client in `src/lib/api/client.ts` and
 * unwraps the CareSync response envelope (`{ success, message, data, meta }`).
 * Login and registration pass `skipAuth: true` so no existing bearer token is
 * sent and a `401` does not trigger the session-expired event.
 *
 * Refresh access token:
 * The current backend (`server/docs/authentication.md`) issues a single
 * stateless access JWT and exposes no refresh endpoint, refresh token, cookie,
 * or server-side revocation store. No refresh function is implemented because
 * there is no verified endpoint to call. A 401 on an authenticated request
 * ends the client session until a backend refresh flow exists.
 */

/** `POST /auth/login` — returns the access JWT and safe user. */
export async function login(
  input: LoginRequest,
  signal?: AbortSignal,
): Promise<AuthenticationResponse> {
  const response = await apiRequest<AuthenticationResponse>({
    method: "POST",
    url: `${AUTH_BASE_PATH}/login`,
    data: input,
    skipAuth: true,
    signal,
  });

  return response.data;
}

/**
 * `POST /auth/register` — creates a patient account and returns the safe user.
 * The backend does not start a session on registration; callers should send
 * the user to sign in after a successful registration.
 */
export async function register(
  input: RegisterRequest,
  signal?: AbortSignal,
): Promise<User> {
  const response = await apiRequest<RegisterResponse>({
    method: "POST",
    url: `${AUTH_BASE_PATH}/register`,
    data: input,
    skipAuth: true,
    signal,
  });

  return response.data.user;
}

/**
 * `GET /auth/me` — validates the in-memory bearer token and returns the
 * current safe user. The shared API client attaches `Authorization: Bearer`.
 */
export async function getCurrentUser(signal?: AbortSignal): Promise<User> {
  const response = await apiRequest<CurrentUserResponse>({
    method: "GET",
    url: `${AUTH_BASE_PATH}/me`,
    signal,
  });

  return response.data.user;
}

/**
 * `POST /auth/logout` — stateless acknowledgement from the backend
 * (`{ revoked: false }`). The caller must discard the local access token even
 * if this request fails, because already-issued JWTs remain valid until expiry.
 */
export async function logout(signal?: AbortSignal): Promise<LogoutResponse> {
  const response = await apiRequest<LogoutResponse>({
    method: "POST",
    url: `${AUTH_BASE_PATH}/logout`,
    signal,
  });

  return response.data;
}
