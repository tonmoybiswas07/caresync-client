# CareSync Client Authentication

This document describes the **frontend authentication foundation** in `client/` (Stage 04, Part 03A), the **login page** built on top of it (Part 03B), and the **patient registration page** (Part 03C). It covers the verified backend contract, type definitions, token strategy, API service, provider/hook, error handling, login and registration UI/integration, role-based redirects, and the backend capabilities still required for persistent cookie-based sessions.

The `/login` and `/register` pages are implemented. `/register` creates **patient** accounts only through `POST /api/v1/auth/register`. The backend returns the created user without a token and has no email-verification step, so registration does not sign the patient in: it redirects to `/login?registered=1`, where the login page confirms the account is ready.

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
| `src/schemas/auth.ts`                   | Zod form schemas mirroring backend validation (used by the login and registration forms).              |
| `src/app/(auth)/layout.tsx`             | Branded auth layout: logo header, centered content, trust footer.                                       |
| `src/app/(auth)/_components/auth-brand-panel.tsx` | Shared CareSync brand aside used by the login and registration cards.                           |
| `src/app/(auth)/login/page.tsx`         | `/login` server page: metadata, brand panel + form card, and the post-registration notice.               |
| `src/app/(auth)/login/_components/login-form.tsx` | Client login form: RHF + Zod, `useAuth().login`, role redirect, loading/error/success states.  |
| `src/app/(auth)/register/page.tsx`      | `/register` server page: metadata, brand panel + patient registration card.                             |
| `src/app/(auth)/register/_components/register-form.tsx` | Client patient registration form: RHF + Zod, `useAuth().register`, password toggles, error/success flow, signed-in guard. |
| `src/components/forms/form-password-input.tsx` | Shared password field with accessible show/hide toggle; `visibilityLabel` customizes the toggle's accessible name. |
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

HttpOnly, `Secure`, `SameSite` cookies are preferable for session persistence, but the backend does not issue or accept them today. Inventing cookie behavior on the client would be dead code and would misrepresent session lifetime. Section 10 lists the backend changes needed before the client can adopt them.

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

Because registration does not start a session, `/register` redirects to `/login?registered=1` after success instead of assuming an authenticated state.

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
- **Intentionally omitted:** "Remember me" (no refresh/persistent session exists in the backend) and "Forgot password?" (no password-reset endpoint exists). Both are documented backend gaps in §1.1 and §10.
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

## 7. Registration page (Part 03C)

Route: `/register` (route group `(auth)`, wrapped by `src/app/(auth)/layout.tsx`).

### 7.1 Backend contract used

Verified in `server/src/modules/auth/*` and exercised live against `POST /api/v1/auth/register`:

| Aspect | Verified behavior |
| ------ | ----------------- |
| Endpoint | `POST /api/v1/auth/register` (`skipAuth: true`) |
| Request body | Exactly `{ name, email, password }` |
| Not supported | No `phone`, `role`, or other profile field exists in the registration schema; any caller-supplied `role` is rejected with `400 ROLE_NOT_ALLOWED` |
| Normalization | Backend trims `name`; trims and lowercases `email`; the password is sent unchanged |
| Password storage | `scrypt` hash with a random salt; plaintext is never stored or returned |
| Success | `201 { success: true, message: "Account registered successfully", data: { user }, meta: null }` — no access token |
| Account defaults | `role: "patient"`, `status: "active"` |
| Email verification | Not implemented on the backend |
| Rate limit | 10 requests per 15 minutes per IP (`429 RATE_LIMIT_EXCEEDED`) |

Because the response contains no token, registration **does not** sign the patient in, and `AuthProvider.register()` intentionally leaves the session untouched.

### 7.2 Fields and UI

- **Layout:** the same branded two-column auth card as login, using the shared `AuthBrandPanel` on the left (`lg+`) and the form column on the right. Single column on mobile and tablet; no horizontal overflow at 390px, 820px, or 1280px.
- **Header:** eyebrow "Patient registration", `h1` "Create your patient account", a short description, and a note that the form creates patient accounts only.
- **Fields (all required, matching the backend schema):**
  - Full name — `name`, `autoComplete="name"`, trimmed
  - Email address — `email`, `type="email"`, `autoComplete="email"`, trimmed/lowercased
  - Password — `password`, `autoComplete="new-password"`, helper text lists the backend rules
  - Confirm password — `confirmPassword`, `autoComplete="new-password"`, client-only (never sent)
- **Phone number:** intentionally omitted because the backend registration schema has no phone field.
- **Password controls:** `FormPasswordInput` provides an accessible show/hide toggle for both fields (`aria-label` "Show/Hide password" and "Show/Hide confirm password", `aria-pressed`, `aria-controls`).
- **Submit:** `SubmitButton` shows a spinner with "Creating your account…", sets `aria-busy="true"`, and disables the button and every input while pending. A `submitLockRef` guard prevents duplicate submissions.
- **Footer:** "Already have a CareSync account? Sign in" links to `/login`.

### 7.3 Validation (client mirror of the backend)

`registerSchema` in `src/schemas/auth.ts`:

| Field | Rules | Messages |
| ----- | ----- | -------- |
| `name` | Required after trim, max 100 chars | "Name is required." / "Name must be at most 100 characters." |
| `email` | Required, trimmed/lowercased, max 254 chars, same regex as backend | "Email address is required." / "Email must be at most 254 characters." / "Enter a valid email address." |
| `password` | Required, 8–128 chars, lowercase, uppercase, number, special character (`[^A-Za-z0-9\s]`) | "Password is required." / "Password must be at least 8 characters long." / "Password must be at most 128 characters." / "Password must include a lowercase letter." / "…an uppercase letter." / "…a number." / "…a special character." |
| `confirmPassword` | Required and must equal `password` | "Please confirm your password." / "Passwords do not match." |

- React Hook Form uses `zodResolver(registerSchema)` with `mode: "onTouched"` and `noValidate`.
- Changing `password` re-runs the confirmation check whenever `confirmPassword` already has a value, so a matching confirmation cannot silently become stale.
- On invalid submit, RHF sets `aria-invalid` / `aria-describedby`, announces messages via `role="alert"`, and focuses the first invalid field.

### 7.4 Submit flow and error handling

1. RHF validates and normalizes the values.
2. The form sends exactly `{ name, email, password }` to `useAuth().register()` → `POST /api/v1/auth/register`. `confirmPassword` is excluded.
3. **Success:** the form resets, shows a "Patient account created" Sonner toast, and calls `router.replace` to `/login?registered=1` (`AUTH_QUERY_PARAMS` in `src/constants/routes.ts`). The login page reads the `registered` parameter on the server inside a `Suspense` boundary and shows an "Account created successfully" notice; the notice is hidden once a login error is displayed.
4. **Failure:** `register()` rejects with `AuthRequestError`; the provider stores safe feedback, the form maps backend `fieldErrors` for `name`/`email`/`password` onto the matching inputs, shows an inline destructive `Alert`, and fires a Sonner error toast. Server-error fields are focused on the next animation frame, after the inputs re-enable.
5. The provider error is cleared on entering and leaving `/register`, so feedback from one auth page never leaks into another.
6. If an already-authenticated visitor opens `/register`, the form is replaced by a "You're signed in as {name}" panel with a link to their workspace and a Sign out button; the registration form appears once they sign out. Registration itself never changes the session.

| Condition | Inline alert title | Message (inline + toast) |
| --------- | ------------------ | ------------------------ |
| Client validation error | — (field messages only) | Zod field messages |
| `409 EMAIL_ALREADY_EXISTS` | "Email already registered" | "An account with this email already exists." + email field error + "Sign in instead" link |
| `400` / `422` | "Check your details" | "Please check the highlighted fields and try again." + backend field messages |
| `429` | "Too many attempts" | "Too many attempts. Please wait a moment and try again." |
| Network failure | "Connection problem" | "Unable to reach CareSync. Check your connection and try again." |
| Timeout | "Connection problem" | "The request timed out. Please try again." |
| `5xx` / invalid response | "CareSync is temporarily unavailable" | "CareSync is having trouble right now. Please try again shortly." |
| Other | "We couldn't create your account" | Generic safe copy from `toAuthErrorFeedback` |
| Success | Toast "Patient account created" | "Welcome to CareSync, {name}. Sign in to continue." then the `/login?registered=1` notice |

### 7.5 Verification

Verified against the running API and production build in headless Chrome: empty submit, invalid email, weak password, password/confirm mismatch, both show/hide toggles, duplicate email (`409`) with field focus and "Sign in instead", successful registration → `/login?registered=1` → login → `/patient`, the already-signed-in guard and sign-out, an offline network failure, and intercepted `500`, `429`, and `400` field-error responses. `npx tsc --noEmit`, ESLint, and `npm run build` pass.

---

## 8. Environment variables

Only one client variable is needed, and it already exists in `client/.env.example`:

| Variable                   | Required | Default                        | Purpose                                              |
| -------------------------- | -------- | ------------------------------ | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | No       | `http://localhost:5001/api/v1` | Base URL of the CareSync API, including `/api/v1`.   |

Rules:

- Never add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or any other secret to client env files. JWT signing and verification happen only in `server/`.
- `NEXT_PUBLIC_*` values are embedded in the browser bundle at build time; rebuild after changing them.

---

## 9. Security considerations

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

## 10. Backend changes required for HttpOnly cookie sessions

To move from in-memory-only JWTs to secure persistent sessions, the backend should add:

1. **Refresh endpoint and token** — e.g. `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` that issue/rotate/revoke a refresh token stored hashed server-side (collection or Redis) with expiry and revocation.
2. **HttpOnly cookie transport** — set the refresh token in an `HttpOnly; Secure; SameSite=Strict|Lax; Path=/api/v1/auth` cookie (and optionally the access token, or keep the access token in memory returned by refresh/login). Use `SameSite=None; Secure` only if cross-site deployment requires it.
3. **CORS credentials** — enable `CORS_CREDENTIALS=true` with an explicit `CORS_ORIGIN` allow-list (never `*`), and add CSRF protection (double-submit token or custom header) for cookie-authenticated state-changing endpoints.
4. **Logout revocation** — `POST /auth/logout` should clear the cookie and revoke the stored refresh token; consider a `tokenVersion` claim on users for immediate access-token invalidation.
5. **Contract docs update** — update `server/docs/authentication.md` with the new request/response shapes and cookie behavior.

Once those exist, the client would switch `apiClient` to `withCredentials: true`, call `/auth/refresh` on startup, keep the access token in memory only, and remove the "reload ends session" limitation. The client validates in-memory tokens via `/auth/me` at mount by design, and the refresh flow should follow that same single-flight, no-loop pattern.

No backend files were changed in this task.

---

## 11. Next step

Role-based route guards / redirects for the `/patient`, `/operator`, and `/admin` workspaces, followed by the dashboard feature stages. Password reset and email verification remain deferred until the backend exposes endpoints for them. The current login and registration flows require no backend changes.
