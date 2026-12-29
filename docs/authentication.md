# CareSync Client Authentication Foundation

This document describes the **frontend authentication foundation** in `client/` (Stage 04, Part 03A). It covers the verified backend contract, type definitions, token strategy, API service, provider/hook, error handling, and the backend capabilities still required for persistent cookie-based sessions.

Login and registration pages are **not** part of this foundation and are intentionally not implemented yet.

The authoritative backend contract lives in [`server/docs/authentication.md`](../../server/docs/authentication.md) and `server/src/modules/auth/*`. If the backend changes, update this document and the client types together.

---

## 1. Verified backend contract

Base URL: `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:5001/api/v1`).

Every response uses the standard CareSync envelope:

```jsonc
// success
{ "success": true, "message": "...", "data": { /* endpoint-specific */ }, "meta": null }

// error
{
  "success": false,
  "message": "...",
  "errors": [{ "field": "email", "code": "INVALID_EMAIL", "message": "..." }]
}
```

| Method | Path                | Auth       | Request body                  | Success `data`                                                      |
| ------ | ------------------- | ---------- | ----------------------------- | ------------------------------------------------------------------- |
| `POST` | `/auth/register`    | Public     | `{ name, email, password }`   | `{ user }` (HTTP `201`, no session/token)                            |
| `POST` | `/auth/login`       | Public     | `{ email, password }`         | `{ accessToken, tokenType: "Bearer", expiresIn, user }` (HTTP `200`) |
| `GET`  | `/auth/me`          | Bearer JWT | —                             | `{ user }`                                                           |
| `POST` | `/auth/logout`      | Bearer JWT | —                             | `{ revoked: false }` (stateless acknowledgement)                     |

`user` (`toSafeUser`) has the shape:

```ts
{
  id: string;
  name: string;
  email: string;
  role: "patient" | "operator" | "admin";
  status: "active" | "inactive" | "suspended";
  profileImage: string | null;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}
```

Error responses verified in the backend (`errors[]` carries `{ field?, code, message }`):

| Status | Backend `errors[].code`                                                              | When                                                                          |
| ------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `400`  | `ROLE_NOT_ALLOWED`, `INVALID_NAME`, `INVALID_EMAIL`, `INVALID_PASSWORD`, `WEAK_PASSWORD` | Invalid registration/login fields; caller-supplied `role` on registration |
| `401`  | *(none — `errors: []`, so the client reports `HTTP_401`)*                            | Wrong email or password (`Invalid email or password`); missing, invalid, expired, deactivated, or role-changed token (`Authentication required`, `Account is not active`, `Authentication token is no longer valid`) |
| `403`  | *(none — `errors: []`, so the client reports `HTTP_403`)*                            | Inactive or suspended account on login (`Account is inactive or suspended`); disallowed role on protected routes |
| `409`  | `EMAIL_ALREADY_EXISTS`                                                               | Registration with an existing email                                           |
| `429`  | `RATE_LIMIT_EXCEEDED`                                                                | Login / registration rate limit reached                                       |

The client's `ApiError.code` is `errors[0]?.code` when the backend provides one, otherwise `HTTP_<status>` (or a client code such as `NETWORK_ERROR`, `REQUEST_TIMEOUT`, `SESSION_EXPIRED`). The UI maps by HTTP status and never depends on a specific backend error code except `EMAIL_ALREADY_EXISTS` for the registration email field.

Notes:

- `expiresIn` is the backend lifetime label (default `"15m"`, from `JWT_ACCESS_EXPIRES_IN`). It is configuration, not a refresh token.
- Public registration always creates a `patient`; privileged roles are provisioned server-side.
- `POST /auth/logout` does **not** revoke an issued JWT. A leaked token stays valid until `exp` unless the account is deactivated/suspended or changes role.

### 1.1 Missing backend capabilities

The current backend has **no** refresh-token flow and **no** cookie support:

- No refresh endpoint (`/auth/refresh` or similar) exists.
- No refresh token is issued; login returns only a short-lived access JWT.
- No cookies are set or read (`CORS_CREDENTIALS=false`, `withCredentials: false`, no `Set-Cookie`).
- No revocation/denylist store exists.

The client therefore **does not implement a refresh function** and does not send credentialed requests. A `401` on an authenticated request ends the local session.

---

## 2. Files and responsibilities

| File                                    | Responsibility                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `src/types/auth.ts`                     | Backend-aligned types: `User`, `UserRole`, `UserStatus`, requests/responses, `AuthStatus`, `AuthState`. |
| `src/services/auth.service.ts`          | `login`, `register`, `getCurrentUser`, `logout` using the shared `apiRequest`.                          |
| `src/lib/auth/session.ts`               | In-memory access-token store, `skipAuth`-aware hooks, session-expired events, SSR guard.               |
| `src/lib/auth/errors.ts`                | `AuthRequestError`, `toAuthErrorFeedback`, `createSessionExpiredFeedback`, `SESSION_EXPIRED_MESSAGE`.  |
| `src/providers/auth-provider.tsx`       | `AuthProvider` and `useAuth()` hook.                                                                    |
| `src/providers/app-providers.tsx`       | Wraps the app in `AuthProvider` and surfaces session-expired toasts.                                    |
| `src/lib/api/client.ts`                 | Shared Axios instance; attaches bearer token; clears it once on `401`.                                  |
| `src/schemas/auth.ts`                   | Zod form schemas mirroring backend validation (for the upcoming form pages).                            |
| `src/config/env.ts` / `.env.example`    | `NEXT_PUBLIC_API_BASE_URL` only; no secrets.                                                           |

---

## 3. Token strategy

**Access token: browser memory only.**

- `POST /auth/login` returns the access JWT; `AuthProvider` stores it via `setAccessToken()` in a module-level variable in `src/lib/auth/session.ts`.
- It is never written to `localStorage`, `sessionStorage`, IndexedDB, or cookies.
- The Axios request interceptor reads it on each request and sets `Authorization: Bearer <token>` unless the request sets `skipAuth: true`.
- The store is browser-only (`typeof window !== "undefined"`). During SSR it always returns `null` and ignores writes, so tokens cannot leak across server-rendered requests.
- **Consequence:** a full page reload or new tab starts without a token. If an in-memory token is present on mount (for example a Fast Refresh/provider remount), the provider calls `GET /auth/me` once to validate it. With no token, the provider makes **zero** network calls.
- After validating an in-memory token on mount, the provider initializes as `loading`/`restoring` when a token exists and `unauthenticated` otherwise.

**Login and registration requests never send an existing token** (`skipAuth: true`), so a stale token cannot turn a wrong-password `401` into a "session expired" event.

**Logout:** calls `POST /auth/logout` only when a token exists, ignores server/network failures, and always clears the local token and state in `finally`.

### Why not cookies yet?

HttpOnly, `Secure`, `SameSite` cookies are preferable for session persistence, but the backend does not issue or accept them today. Inventing cookie behavior on the client would be dead code and would misrepresent session lifetime. Section 8 lists the backend changes needed before the client can adopt them.

---

## 4. Provider and hook

`useAuth()` (must be used under `AuthProvider`) returns:

```ts
interface AuthContextValue {
  status: "loading" | "authenticated" | "unauthenticated";
  user: User | null;
  pendingAction: "restoring" | "login" | "register" | "logout" | null;
  error: AuthErrorState | null; // { message, fieldErrors, status, code }

  isAuthenticated: boolean; // status === "authenticated" && user !== null
  role: UserRole | null;
  isLoading: boolean;       // any pending action
  isInitializing: boolean;  // validating a token at startup / refresh
  isLoggingIn: boolean;
  isRegistering: boolean;
  isLoggingOut: boolean;

  login(input: LoginRequest): Promise<User>;
  register(input: RegisterRequest): Promise<User>;
  logout(): Promise<void>;
  refreshUser(): Promise<User | null>;
  clearError(): void;
}
```

Behavior:

| Action                 | Network call                              | On success                                                     | On failure                                                                                   |
| ---------------------- | ----------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Mount                  | `GET /auth/me` only if a token is in memory | `authenticated` with user                                   | Clears token, `unauthenticated`, session error feedback                                      |
| `login(input)`         | `POST /auth/login`                        | Stores token, `authenticated` with user                        | Clears token and any old session, `unauthenticated`, stores safe feedback, throws `AuthRequestError` |
| `register(input)`      | `POST /auth/register`                     | Returns created `user`; **does not** sign in or change session | Leaves current session/status intact, stores safe feedback, throws `AuthRequestError`        |
| `logout()`             | `POST /auth/logout` if token exists       | Returns `void`                                                 | Errors swallowed; local session always cleared                                               |
| `refreshUser()`        | `GET /auth/me` only if a token exists     | Updates user, `authenticated`                                  | Clears token, `unauthenticated`, returns `null`                                              |
| Session-expired event  | none                                      | —                                                              | `unauthenticated` with `SESSION_EXPIRED_MESSAGE`                                             |

Loop and duplication prevention:

- A `restoreStartedRef` guard ensures the startup effect runs `/auth/me` at most once per provider mount, including React StrictMode double-invocation.
- There is no automatic refresh timer or retry loop because no refresh endpoint exists.
- Concurrent `401` responses clear the token only once (`clearAccessToken()` returns `true` only when a token was actually present), so session-expired feedback fires once.

Because registration does not start a session, the future registration page should redirect to sign-in after success instead of assuming an authenticated state.

---

## 5. Error handling

`apiRequest` rejects with normalized `ApiError` values (`status`, `code`, `kind`, `fieldErrors`). `toAuthErrorFeedback(error, context)` maps them to a fixed, user-safe `AuthErrorState`; raw server messages and stack traces are never shown.

| Condition                                   | User-facing result                                                                 |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| `401` on login                              | "Invalid email or password."                                                       |
| `401` on `/auth/me` or session restore      | "Your session has expired. Please sign in again." + session cleared                |
| `401` on logout                             | Ignored; session cleared locally                                                   |
| `403` on login                              | "This account is inactive or suspended. Please contact support for help."         |
| `403` on session validation                 | "Your account no longer has access to this session. Please sign in again."        |
| `403` elsewhere                             | "You do not have permission to complete this action."                              |
| `400` / `422`                               | Field errors from the backend's `errors[].field/message` (sanitized, truncated)    |
| `409 EMAIL_ALREADY_EXISTS` (register)       | "An account with this email already exists." + `email` field error                 |
| `429`                                       | "Too many attempts. Please wait a moment and try again."                           |
| Timeout                                     | "The request timed out. Please try again."                                         |
| Network failure                             | "Unable to reach CareSync. Check your connection and try again."                   |
| `5xx` / invalid response / unknown          | "CareSync is having trouble right now. Please try again shortly." or generic copy  |

`login` and `register` reject with `AuthRequestError`, whose `.feedback` is the safe `AuthErrorState` and whose standard `cause` holds the original error for diagnostics only. UI code should render `error.message` and `error.fieldErrors` from the hook or the thrown error's `feedback`, never `cause`.

When an authenticated request (outside `skipAuth`) returns `401`, the shared API client clears the token and emits a session-expired event. `AppProviders` shows a Sonner toast and `AuthProvider` switches to `unauthenticated` with `SESSION_EXPIRED_MESSAGE`.

Note: the future `/login` page should avoid triggering this session-expired toast for expected wrong-password `401`s. `login` uses `skipAuth: true`, so it will not emit the event.

---

## 6. Environment variables

Only one client variable is needed, and it already exists in `client/.env.example`:

| Variable                   | Required | Default                        | Purpose                                              |
| -------------------------- | -------- | ------------------------------ | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | No       | `http://localhost:5001/api/v1` | Base URL of the CareSync API, including `/api/v1`.   |

Rules:

- Never add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or any other secret to client env files. JWT signing and verification happen only in `server/`.
- `NEXT_PUBLIC_*` values are embedded in the browser bundle at build time; rebuild after changing them.

---

## 7. Security considerations

- **No persistent token storage.** The access token lives in memory only; XSS cannot read it from web storage, and a reload drops the session.
- **No secrets in the client.** Only the public API base URL is exposed. Passwords are sent over the login/register request body and never stored or logged.
- **Bearer attachment only on non-`skipAuth` requests.** Login and registration never carry an existing token; public probes do not either.
- **No console logging** of requests, tokens, or payloads in the API client.
- **Safe errors.** Server-provided messages are not rendered verbatim; only status-based copy and backend field-level validation errors (for `400`/`409`/`422`) are surfaced.
- **SSR isolation.** The token store is a no-op on the server, preventing cross-request token leakage.
- **Residual risks that require backend work:**
  - The access JWT (15m default) remains valid after logout until expiry because logout is stateless.
  - There is no refresh mechanism, so deploying a short-lived access token without refresh forces frequent re-login; adding refresh requires the backend work below.
  - Without an HttpOnly cookie session, a page refresh signs the user out (acceptable for this stage, not ideal for production).
  - Rate limiting is in-memory on the backend (single instance) — a backend concern noted in `server/docs/authentication.md`.

---

## 8. Backend changes required for HttpOnly cookie sessions

To move from in-memory-only JWTs to secure persistent sessions, the backend should add:

1. **Refresh endpoint and token** — e.g. `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` that issue/rotate/revoke a refresh token stored hashed server-side (collection or Redis) with expiry and revocation.
2. **HttpOnly cookie transport** — set the refresh token in an `HttpOnly; Secure; SameSite=Strict|Lax; Path=/api/v1/auth` cookie (and optionally the access token, or keep the access token in memory returned by refresh/login). Use `SameSite=None; Secure` only if cross-site deployment requires it.
3. **CORS credentials** — enable `CORS_CREDENTIALS=true` with an explicit `CORS_ORIGIN` allow-list (never `*`), and add CSRF protection (double-submit token or custom header) for cookie-authenticated state-changing endpoints.
4. **Logout revocation** — `POST /auth/logout` should clear the cookie and revoke the stored refresh token; consider a `tokenVersion` claim on users for immediate access-token invalidation.
5. **Contract docs update** — update `server/docs/authentication.md` with the new request/response shapes and cookie behavior.

Once those exist, the client would switch `apiClient` to `withCredentials: true`, call `/auth/refresh` on startup, keep the access token in memory only, and remove the "reload ends session" limitation. The client validates in-memory tokens via `/auth/me` at mount by design, and the refresh flow should follow that same single-flight, no-loop pattern.

No backend files were changed in this task.

---

## 9. Suggested next step

Implement the **Login page** (`(auth)/login`) using `useAuth().login` and the existing `loginSchema` + React Hook Form field wrappers, with loading/disabled submit state, safe field/general error display, and a link to registration. Do not auto-login after registration; route registration success to sign-in. Role-based route guards and redirects should follow once both forms exist.
