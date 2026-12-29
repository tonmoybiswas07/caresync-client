# CareSync Client Authentication

This document describes the **frontend authentication foundation** in `client/` (Stage 04, Part 03A) and the **login page** built on top of it (Part 03B). It covers the verified backend contract, type definitions, token strategy, API service, provider/hook, error handling, login UI and integration, role-based redirects, and the backend capabilities still required for persistent cookie-based sessions.

The `/login` page is implemented. Registration is **not** implemented yet — only the reserved `/register` route constant and navigation links exist, and the login page's "Register as a patient" link points at that reserved route.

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

Because there is no refresh token or persistent session, the login page intentionally **omits a "Remember me" option** — adding one would misrepresent the session lifetime.

The backend also has **no password-reset endpoint** (`POST /auth/forgot-password` or similar), so the login page intentionally **omits a "Forgot password?" link** rather than pointing to a non-existent flow.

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
| `src/providers/app-providers.tsx`       | Wraps the app in `AuthProvider`; shows a session-expired toast and sends the visitor to `/login`.       |
| `src/lib/api/client.ts`                 | Shared Axios instance; attaches bearer token; clears it once on `401`.                                  |
| `src/schemas/auth.ts`                   | Zod form schemas mirroring backend validation (used by the login form; register schema ready).          |
| `src/app/(auth)/layout.tsx`             | Branded auth layout: logo header, centered content, trust footer.                                       |
| `src/app/(auth)/login/page.tsx`         | `/login` server page: metadata, two-column brand panel + form card.                                     |
| `src/app/(auth)/login/_components/login-form.tsx` | Client login form: RHF + Zod, `useAuth().login`, role redirect, loading/error/success states.  |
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

When an authenticated request (outside `skipAuth`) returns `401`, the shared API client clears the token and emits a session-expired event. `AuthProvider` switches to `unauthenticated` with `SESSION_EXPIRED_MESSAGE`, and `AppProviders` shows a Sonner toast and redirects to `/login` (unless already there). The login form then shows the stored session-expired message inline.

The login page does not trigger this session-expired toast for expected wrong-password `401`s: `login` uses `skipAuth: true`, so the API client never emits the event for a failed sign-in.

---

## 6. Login page (Part 03B)

Route: `/login` (route group `(auth)`, wrapped by `src/app/(auth)/layout.tsx`).

### 6.1 UI

- **Layout:** branded auth header with a link back to the public site, a centered two-column card (teal-to-blue CareSync brand panel with service highlights on `lg+`, form column on all sizes), and a short trust footer. Fully responsive; single column on mobile/tablet.
- **Form column:** eyebrow, `h1` "Welcome back", short description, email input, password input with accessible show/hide toggle (`aria-pressed`, `aria-label` "Show password" / "Hide password", `aria-controls`), full-width submit button, and the "Register as a patient" link (`ROUTES.auth.register`).
- **Intentionally omitted:** "Remember me" (no refresh/persistent session exists in the backend) and "Forgot password?" (no password-reset endpoint exists). Both are documented backend gaps in §1.1 and §9.
- **Components reused:** `FormInput`, `FormPasswordInput`, `SubmitButton`, `Alert`, `LoadingSpinner`, `ResponsiveContainer`, `Logo`, design tokens from `globals.css`.

### 6.2 Validation

`loginSchema` in `src/schemas/auth.ts` mirrors `validateLoginInput` in `server/src/modules/auth/auth.validation.ts`:

| Field    | Rules                                                                                     |
| -------- | ----------------------------------------------------------------------------------------- |
| `email`  | Required, trimmed and lowercased, max 254 chars, same regex as the backend (`EMAIL_PATTERN`) |
| `password` | Required, max 128 chars (the backend does not apply registration complexity rules at login) |

- React Hook Form uses `zodResolver(loginSchema)` with `mode: "onTouched"`; `noValidate` disables native browser bubbles so messages come from Zod.
- Messages: "Email address is required.", "Enter a valid email address.", "Email must be at most 254 characters.", "Password is required.", "Password must be at most 128 characters."
- On invalid submit, RHF marks `aria-invalid`, links errors with `aria-describedby`, announces them via `role="alert"`, and focuses the first invalid field.
- Inputs, password toggle, and submit button are disabled while a request is in flight.

### 6.3 Submit flow and authentication states

1. RHF validates/normalizes values; `POST /api/v1/auth/login` receives exactly `{ email, password }` (`skipAuth: true`).
2. `useAuth().login(values)` calls the Part 03A service, stores the returned access token in memory only, and sets `AuthProvider` state to `authenticated` with the backend's safe `user`. No extra `GET /auth/me` call is needed because login already returns the user.
3. The form never reads a role from user input or the URL.
4. Failures reject with `AuthRequestError`; the provider stores safe `error` feedback, the form maps backend `fieldErrors` for `email`/`password` onto the inputs, shows an inline destructive `Alert`, and fires a Sonner error toast.
5. A `submitLockRef` plus disabled submit button prevents duplicate submissions.

| Condition | Inline alert title | Message (inline + toast) |
| --------- | ------------------ | ------------------------ |
| Validation error | — (field messages only) | Field-level Zod messages |
| `401` wrong email/password | "We couldn't sign you in" | "Invalid email or password." |
| `403` inactive/suspended | "Account unavailable" | "This account is inactive or suspended. Please contact support for help." |
| `400` / `422` | "Check your sign-in details" | "Please check your email and password and try again." + backend field messages |
| `429` | "Too many attempts" | "Too many attempts. Please wait a moment and try again." |
| Network failure | "Connection problem" | "Unable to reach CareSync. Check your connection and try again." |
| Timeout | "Connection problem" | "The request timed out. Please try again." |
| `5xx` / invalid response | "CareSync is temporarily unavailable" | "CareSync is having trouble right now. Please try again shortly." |
| Session expired (from `AppProviders`) | "Your session has expired" | "Your session has expired. Please sign in again." |
| Success | Toast "Signed in successfully" | "Welcome back, {name}. Redirecting to your {portal}…" + brief "You're signed in" state |

While an in-memory token is being validated on mount, the form column shows a "Checking your session…" status instead of the form. The button shows a spinner with "Signing in…" and `aria-busy="true"` while pending.

### 6.4 Role-based redirect

After login, the destination comes from `ROLE_META[user.role].homePath` (`src/constants/roles.ts`), where `user` is the object returned by `POST /auth/login`:

| Backend role | Redirect destination | Route constant |
| ------------ | -------------------- | -------------- |
| `patient` | `/patient` | `ROUTES.patient.home` |
| `operator` | `/operator` | `ROUTES.operator.home` |
| `admin` | `/admin` | `ROUTES.admin.home` |

**Routing decision:** the suggested `/patient/dashboard`, `/operator/dashboard`, and `/admin/dashboard` routes do not exist in this application. The agreed routing structure (`src/constants/routes.ts`) uses the workspace roots `/patient`, `/operator`, and `/admin` as each role's dashboard home, and those pages already render inside their respective `DashboardLayout`. Redirecting to the workspace roots keeps the login page aligned with existing routes and navigation (`DASHBOARD_NAVIGATION`). If `/…/dashboard` paths are introduced later, only `ROLE_META[role].homePath` needs updating.

The redirect uses `router.replace`, so the login page is not left in browser history. Role-based route guards for the workspaces are a later stage; the API already enforces authorization on every protected endpoint.

---

## 7. Environment variables

Only one client variable is needed, and it already exists in `client/.env.example`:

| Variable                   | Required | Default                        | Purpose                                              |
| -------------------------- | -------- | ------------------------------ | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | No       | `http://localhost:5001/api/v1` | Base URL of the CareSync API, including `/api/v1`.   |

Rules:

- Never add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or any other secret to client env files. JWT signing and verification happen only in `server/`.
- `NEXT_PUBLIC_*` values are embedded in the browser bundle at build time; rebuild after changing them.

---

## 8. Security considerations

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

## 9. Backend changes required for HttpOnly cookie sessions

To move from in-memory-only JWTs to secure persistent sessions, the backend should add:

1. **Refresh endpoint and token** — e.g. `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` that issue/rotate/revoke a refresh token stored hashed server-side (collection or Redis) with expiry and revocation.
2. **HttpOnly cookie transport** — set the refresh token in an `HttpOnly; Secure; SameSite=Strict|Lax; Path=/api/v1/auth` cookie (and optionally the access token, or keep the access token in memory returned by refresh/login). Use `SameSite=None; Secure` only if cross-site deployment requires it.
3. **CORS credentials** — enable `CORS_CREDENTIALS=true` with an explicit `CORS_ORIGIN` allow-list (never `*`), and add CSRF protection (double-submit token or custom header) for cookie-authenticated state-changing endpoints.
4. **Logout revocation** — `POST /auth/logout` should clear the cookie and revoke the stored refresh token; consider a `tokenVersion` claim on users for immediate access-token invalidation.
5. **Contract docs update** — update `server/docs/authentication.md` with the new request/response shapes and cookie behavior.

Once those exist, the client would switch `apiClient` to `withCredentials: true`, call `/auth/refresh` on startup, keep the access token in memory only, and remove the "reload ends session" limitation. The client validates in-memory tokens via `/auth/me` at mount by design, and the refresh flow should follow that same single-flight, no-loop pattern.

No backend files were changed in this task.

---

## 10. Next step

Implement the **Registration page** (`(auth)/register`) using `useAuth().register` and the existing `registerSchema` + React Hook Form field wrappers, with loading/disabled submit state, safe field/general error display, and a link back to login. Do not auto-login after registration (the backend returns only `{ user }`); route registration success to `/login` with a success message. Password reset stays deferred until the backend exposes an endpoint. Role-based route guards for the workspaces should follow once both forms exist.
