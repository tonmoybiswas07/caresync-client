/**
 * Shared authentication types, aligned with the CareSync API.
 * Roles are defined by the backend (`server/src/modules/user/user.schema.ts`).
 */

export type UserRole = "patient" | "operator" | "admin";

export type UserStatus = "active" | "inactive" | "suspended";

export type AuthTokenType = "Bearer";

/** Safe user object returned by the API (`toSafeUser`); never contains credentials. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  profileImage: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `data` of `POST /auth/login`. */
export interface LoginResult {
  accessToken: string;
  tokenType: AuthTokenType;
  /** Lifetime label such as "15m". */
  expiresIn: string;
  user: AuthUser;
}

/** `data` of `POST /auth/register`. */
export interface RegisterResult {
  user: AuthUser;
}

/** `data` of `GET /auth/me`. */
export interface CurrentUserResult {
  user: AuthUser;
}

/** `data` of `POST /auth/logout` (stateless acknowledgement). */
export interface LogoutResult {
  revoked: boolean;
}
