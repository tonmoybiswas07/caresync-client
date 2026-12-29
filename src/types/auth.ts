/**
 * Shared authentication types, aligned with the CareSync API.
 *
 * Verified backend contract (`server/src/modules/auth/*`,
 * `server/docs/authentication.md`):
 * - roles: `patient`, `operator`, `admin`
 * - `POST /auth/register` → `{ user }`
 * - `POST /auth/login` → `{ accessToken, tokenType: "Bearer", expiresIn, user }`
 * - `GET /auth/me` → `{ user }`
 * - `POST /auth/logout` → `{ revoked: boolean }`
 *
 * The API wraps every payload in `{ success: true, message, data, meta }`;
 * services in `src/services/auth.service.ts` unwrap `data` before returning.
 * `AuthUser` objects come from the backend's `toSafeUser()` allow-list and
 * never include `passwordHash`. Timestamps are serialized ISO date strings.
 */

export type UserRole = "patient" | "operator" | "admin";

export type UserStatus = "active" | "inactive" | "suspended";

export type AuthTokenType = "Bearer";

/** Safe user object returned by the API (`toSafeUser`). */
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  profileImage: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `POST /auth/login` request body. */
export interface LoginRequest {
  email: string;
  password: string;
}

/** `POST /auth/register` request body. Public registration creates patients only. */
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

/** `data` of `POST /auth/login` — also the shared authenticated-session payload. */
export interface AuthenticationResponse {
  accessToken: string;
  tokenType: AuthTokenType;
  /** Backend lifetime label such as `"15m"` (from `JWT_ACCESS_EXPIRES_IN`). */
  expiresIn: string;
  user: User;
}

/** Backend login `data` and shared authentication payload are the same shape. */
export type LoginResponse = AuthenticationResponse;

/** `data` of `POST /auth/register`. The account is created without a session. */
export interface RegisterResponse {
  user: User;
}

/** `data` of `GET /auth/me`. */
export interface CurrentUserResponse {
  user: User;
}

/**
 * `data` of `POST /auth/logout`. The backend is stateless today and always
 * returns `{ revoked: false }`; the client must discard its access token.
 */
export interface LogoutResponse {
  revoked: boolean;
}

/**
 * Provider-level authentication status:
 * - `loading`: validating an existing in-memory token against `GET /auth/me`
 * - `authenticated`: `user` is present and backed by a current access token
 * - `unauthenticated`: no verified session
 */
export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthPendingAction = "restoring" | "login" | "register" | "logout";

/** User-safe error feedback derived from normalized API errors. */
export interface AuthErrorState {
  message: string;
  fieldErrors: Partial<Record<string, string>>;
  status: number | null;
  code: string | null;
}

/** Serializable slice of the authentication state managed by `AuthProvider`. */
export interface AuthState {
  status: AuthStatus;
  user: User | null;
  pendingAction: AuthPendingAction | null;
  error: AuthErrorState | null;
}
