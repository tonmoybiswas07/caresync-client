# CareSync Client Authentication

This document describes the **frontend authentication foundation** in `client/` (Stage 04, Part 03A), the **login page** built on top of it (Part 03B), the **patient registration page** (Part 03C), and **protected routes with role-based access control** (Part 03D). It covers the verified backend contract, type definitions, token strategy, API service, provider/hook, error handling, login and registration UI/integration, guards, redirects, logout, session-persistence behavior, testing results, and the backend capabilities still required for persistent cookie-based sessions.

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
| `src/lib/auth/redirect.ts`              | Safe return-path validation, workspace ownership lookup, post-login destination, login URL builder, one-shot sign-out marker (`resolveGuardLoginHref`). |
| `src/providers/auth-provider.tsx`       | `AuthProvider` and `useAuth()` hook. Logout keeps session-expired feedback when the logout request itself returns `401`. |
| `src/providers/app-providers.tsx`       | Wraps the app in `AuthProvider`; shows a session-expired toast and sends the visitor to `/login` (with a safe `next` return path when on a workspace route). |
| `src/components/auth/protected-route.tsx` | Authentication gate: `AuthLoading` while restoring, redirect to `/login` when unauthenticated, renders children only when authenticated. |
| `src/components/auth/role-guard.tsx`    | Composes `ProtectedRoute` with a runtime role check; authenticated users without an allowed role are sent to `/unauthorized`. |
| `src/components/auth/auth-loading.tsx`  | Full-page accessible "Verifying your session…" / "Redirecting…" loading state that replaces protected content. |
| `src/components/auth/logout-button.tsx` | Reusable sign-out control: `useAuth().logout()`, one-shot plain-`/login` redirect marker, pending state, duplicate-click guard, toast feedback. |
| `src/components/auth/index.ts`          | Barrel exports for the auth components.                                                                 |
| `src/app/unauthorized/page.tsx` + `_components/unauthorized-panel.tsx` | Standalone `/unauthorized` access-denied page (noindex) with CareSync branding, role-aware explanation, "Back to dashboard", and "Go home". |
| `src/components/dashboard/dashboard-account.tsx` | Client account summary in the dashboard header; reads the real `useAuth()` user and renders `LogoutButton`. |
| `src/app/(patient)/layout.tsx`, `(operator)/layout.tsx`, `(admin)/layout.tsx` | Wrap `DashboardLayout` in `RoleGuard` with the single allowed role (`patient`, `operator`, `admin`). |
| `next.config.ts`                        | 307 redirects: `/patient` → `/patient/dashboard` (since Part 05A; see [`patient-dashboard.md`](patient-dashboard.md)), and `/operator/dashboard` → `/operator`, `/admin/dashboard` → `/admin`. |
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

**Logout:** calls `POST /auth/logout` only when a token exists, ignores server/network failures, and always clears the local token and state in `finally`. If that request returns `401` (the token was already invalid or expired), the session-expired error feedback produced by the API client is kept for the login page instead of being replaced with a blank state.

**Session persistence:** because the token lives only in module memory, the session ends on every full page reload, direct visit in a new tab, or new tab in the same browser profile. Each of those starts unauthenticated, makes no `GET /auth/me` call (there is no token), and a protected URL redirects to `/login?next=…`.

### Why not cookies yet?

HttpOnly, `Secure`, `SameSite` cookies are preferable for session persistence, but the backend does not issue or accept them today. Inventing cookie behavior on the client would be dead code and would misrepresent session lifetime. Section 11 lists the backend changes needed before the client can adopt them.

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
| `logout()`             | `POST /auth/logout` if token exists       | Returns `void`                                                 | Errors swallowed; local session always cleared; session-expired feedback preserved if the call returned `401` |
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
| `401` on logout                             | Session cleared locally; if the token was already invalid, the session-expired toast/inline feedback is kept |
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

When an authenticated request (outside `skipAuth`) returns `401`, the shared API client clears the token and emits a session-expired event. `AuthProvider` switches to `unauthenticated` with `SESSION_EXPIRED_MESSAGE`, and `AppProviders` shows a Sonner toast and redirects to `/login` (unless already there), keeping a validated `next` return path when the visitor was on a `/patient`, `/operator`, or `/admin` route. The login form then shows the stored session-expired message inline.

The login page does not trigger this session-expired toast for expected wrong-password `401`s: `login` uses `skipAuth: true`, so the API client never emits the event for a failed sign-in.

---

## 6. Login page (Part 03B)

Route: `/login` (route group `(auth)`, wrapped by `src/app/(auth)/layout.tsx`).

### 6.1 UI

- **Layout:** branded auth header with a link back to the public site, a centered two-column card (teal-to-blue CareSync brand panel with service highlights on `lg+`, form column on all sizes), and a short trust footer. Fully responsive; single column on mobile/tablet.
- **Form column:** eyebrow, `h1` "Welcome back", short description, email input, password input with accessible show/hide toggle (`aria-pressed`, `aria-label` "Show password" / "Hide password", `aria-controls`), full-width submit button, and the "Register as a patient" link (`ROUTES.auth.register`).
- **Intentionally omitted:** "Remember me" (no refresh/persistent session exists in the backend) and "Forgot password?" (no password-reset endpoint exists). Both are documented backend gaps in §1.1 and §11.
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

After login, the destination is resolved by `getPostLoginDestination(user.role, returnTo)` (`src/lib/auth/redirect.ts`), where `user` is the object returned by `POST /auth/login` and `returnTo` is the validated `next` query value from the login URL:

| Backend role | Default destination | Route constant |
| ------------ | ------------------- | -------------- |
| `patient` | `/patient/dashboard` | `ROUTES.patient.home` |
| `operator` | `/operator` | `ROUTES.operator.home` |
| `admin` | `/admin` | `ROUTES.admin.home` |

- A safe `next` path is honored **only** when it belongs to the same role's workspace (for example `/patient/appointments?status=pending&page=2` or `/patient/appointments/<id>` for a patient). A path belonging to another role (such as `/admin` for a patient), an auth page, `/unauthorized`, or any external/unsafe value falls back to the role's dashboard home. An unknown runtime role goes to `/unauthorized`.
- **Routing decision:** the canonical dashboard homes are `/patient/dashboard` (implemented in Part 05A), `/operator`, and `/admin` (`ROLE_META[*].homePath`, `ROUTES.*.home`, `DASHBOARD_NAVIGATION`). `next.config.ts` serves **307 redirects**: `/patient` → `/patient/dashboard`, and the suggested `/operator/dashboard` / `/admin/dashboard` URLs → `/operator` / `/admin`, before the route guard runs. Page-level redirect files were tried first and abandoned because a prerendered redirect page returned HTTP 200 with an embedded client redirect rather than an HTTP 307.
- **Workspace detection:** `RoleMeta.workspaceRoot` (`/patient`, `/operator`, `/admin`) is what `getWorkspaceRoleForPath` matches, so `/patient/dashboard` and other `/patient/...` paths remain patient-workspace paths even though `ROUTES.patient.home` is `/patient/dashboard`.

The redirect uses `router.replace`, so the login page is not left in browser history. Role-based route guards are implemented for all three workspaces (Section 8); the API still enforces authorization on every protected endpoint.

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

> **Part 05A update:** the post-login patient destination is now `/patient/dashboard` (the `/patient` URL still resolves there through a 307 redirect). The historical `/patient` paths in this registration verification record refer to that same patient workspace.

---

## 8. Protected routes and role-based access control (Part 03D)

> **Security boundary:** these guards are a navigation and UX layer. The CareSync API remains the authorization boundary — `authenticate` verifies the bearer JWT and account status on every protected request, and `authorize(...roles)` rejects disallowed roles. Hiding or redirecting a client route never grants access to data.

> **Part 05A note:** this section records the Part 03D guard implementation and verification. Since Part 05A the implemented patient page lives at `/patient/dashboard` (with `/patient` returning a 307 redirect there); the route map and matrix below reflect that current state, while the historical Part 03D verification bullets in 8.8 still mention `/patient` as it was before the dashboard existed.
>
> **Part 05B/05C note:** the patient booking page (`/patient/book-appointment/[doctorId]`, Part 05B), the patient "My Appointments" page (`/patient/appointments`, Part 05C) and appointment details (`/patient/appointments/[id]`, Part 05C) are now implemented under the same `(patient)` guard, and the route map below includes them. See [`appointment-booking.md`](appointment-booking.md) and [`patient-appointments.md`](patient-appointments.md).

### 8.1 Route map

| URL | Protection | Allowed role(s) | Guest behavior | Wrong-role behavior |
| --- | --- | --- | --- | --- |
| `/patient/dashboard` | `RoleGuard allowedRoles={["patient"]}` in `(patient)/layout.tsx` | `patient` | `/login?next=%2Fpatient%2Fdashboard` | `/unauthorized` |
| `/patient/appointments` | `RoleGuard allowedRoles={["patient"]}` in `(patient)/layout.tsx` | `patient` | `/login?next=%2Fpatient%2Fappointments` (query string preserved) | `/unauthorized` |
| `/patient/appointments/[id]` | `RoleGuard allowedRoles={["patient"]}` in `(patient)/layout.tsx` | `patient` | `/login?next=%2Fpatient%2Fappointments%2F<id>` | `/unauthorized` |
| `/patient/book-appointment/[doctorId]` | `RoleGuard allowedRoles={["patient"]}` in `(patient)/layout.tsx` | `patient` | `/login?next=%2Fpatient%2Fbook-appointment%2F<doctorId>` | `/unauthorized` |
| `/patient` | `next.config.ts` redirect | — | 307 to `/patient/dashboard`, then the row above | Same as `/patient/dashboard` |
| `/operator` | `RoleGuard allowedRoles={["operator"]}` in `(operator)/layout.tsx` | `operator` | `/login?next=%2Foperator` | `/unauthorized` |
| `/admin` | `RoleGuard allowedRoles={["admin"]}` in `(admin)/layout.tsx` | `admin` | `/login?next=%2Fadmin` | `/unauthorized` |
| `/operator/dashboard`, `/admin/dashboard` | `next.config.ts` redirect aliases | — | 307 to `/operator`, `/admin`, then the guard applies | Same as the canonical root |
| `/unauthorized` | None (standalone) | Public | Access-denied page | Access-denied page |
| `/login`, `/register` | None (auth pages) | Public | Auth forms | Signed-in visitors are redirected to their own workspace (or a safe `next`) |
| `/`, `/design-system` (dev), 404 | None (public) | Public | Public pages | Public pages |

The implemented pages are `/patient/dashboard` (Part 05A), `/patient/book-appointment/[doctorId]` (Part 05B), `/patient/appointments` and `/patient/appointments/[id]` (Part 05C), `/operator`, and `/admin`. The remaining routes — `/patient/profile`, `/patient/payments`, `/operator/appointments`, `/admin/users`, and every other path listed only in `ROUTES` — are **not implemented**. They return the styled 404 and are not protected by a layout guard yet. Creating them in a feature stage will automatically place them under the matching guarded layout (for example, a page at `src/app/(patient)/patient/payments/page.tsx` inherits `(patient)/layout.tsx`). The patient dashboard does not link to these remaining paths: the matching sidebar and quick-action items are rendered as disabled "Coming soon" controls (see [`patient-dashboard.md`](patient-dashboard.md)). A `next` path inside the patient workspace — including `/patient/appointments?status=…&page=…` and `/patient/appointments/<id>` — is accepted by `getSafeReturnPath` and honored after patient login, so guests return to the exact listing/filter or details page they requested; non-patient roles drop a patient `next` and land in their own workspace. The patient-appointments behavior (backend ownership enforcement, invalid/not-found/forbidden states) is documented in [`patient-appointments.md`](patient-appointments.md).

### 8.2 Guard architecture

```text
(patient|operator|admin)/layout.tsx
└── RoleGuard allowedRoles={["<role>"]}
    └── ProtectedRoute                      ← authentication gate
        ├── AuthLoading                     ← status === "loading" or unauthenticated
        └── RoleCheck                       ← role gate (rendered only when authenticated)
            ├── AuthLoading                 ← role missing/not allowed, while redirecting
            └── DashboardLayout + page      ← rendered only when role is allowed
```

- **`ProtectedRoute`** (`src/components/auth/protected-route.tsx`) reads `status` and `isAuthenticated` from `useAuth()`.
  - `status === "loading"` (an in-memory token is being validated, e.g. after a Fast Refresh remount) renders `AuthLoading` ("Verifying your session…"). No protected children render.
  - Unauthenticated visitors render `AuthLoading` ("Redirecting to sign in…") and `router.replace(resolveGuardLoginHref(pathname + search))` in an effect. Protected children are never mounted first, so there is no content flash.
  - Authenticated visitors render `children`.
- **`RoleGuard`** (`src/components/auth/role-guard.tsx`) wraps `ProtectedRoute` and adds `RoleCheck` inside it. `RoleCheck` computes `hasAccess = isAuthenticated && isUserRole(role) && allowedRoles.includes(role)`. The role comes only from the backend-returned `user` in `AuthProvider` (never from a query parameter, form field, or client storage). If access is missing, it renders `AuthLoading` ("Checking your access…") and `router.replace("/unauthorized")`.
- **No latched redirect flags:** both effects re-evaluate on every activation. Next.js 16 may preserve a previously visited route tree and reveal it again on a later client-side navigation; a one-shot "redirect already sent" ref would leave the revealed tree stuck on its loading state. The guards therefore redirect every time they are active with a failing condition.
- **`DashboardLayout`** now composes `DashboardAccount` in `DashboardHeader`; this client component reads the real `useAuth()` user (name, email, avatar initials/fallback) and renders `LogoutButton`. No placeholder account is shown without a session.

### 8.3 Role permissions and redirect matrix

| Signed-in role | Patient workspace | Operator workspace | Admin workspace | Default destination | `/unauthorized` "Back to dashboard" |
| --- | --- | --- | --- | --- | --- |
| Guest (no session) | `/login?next=%2Fpatient%2Fdashboard` | `/login?next=%2Foperator` | `/login?next=%2Fadmin` | `/login` after sign-in | `/login` |
| `patient` | Allowed (`/patient/dashboard`) | `/unauthorized` | `/unauthorized` | `/patient/dashboard` | `/patient/dashboard` |
| `operator` | `/unauthorized` | Allowed (`/operator`) | `/unauthorized` | `/operator` | `/operator` |
| `admin` | `/unauthorized` | `/unauthorized` | Allowed (`/admin`) | `/admin` | `/admin` |
| Unknown runtime role | `/unauthorized` | `/unauthorized` | `/unauthorized` | `/unauthorized` | `/login` |

The backend applies the same model to its endpoints: a valid token for the wrong role is rejected with `403`, and missing/invalid/expired tokens with `401`.

### 8.4 Redirects and return-path validation

`src/lib/auth/redirect.ts` centralizes every redirect decision:

| Function | Purpose |
| --- | --- |
| `getWorkspaceRoleForPath(pathname)` | Returns `patient`, `operator`, or `admin` when the path equals or is nested under that role's `RoleMeta.workspaceRoot` (`/patient`, `/operator`, `/admin`); otherwise `null`. |
| `getSafeReturnPath(raw)` | Validates an untrusted `next` value and returns an app-relative workspace URL (pathname + search + hash), or `null`. |
| `getPostLoginDestination(role, requestedPath)` | Post-login destination: a safe path owned by the signed-in user's workspace, otherwise `ROLE_META[role].homePath`; unknown role → `/unauthorized`. |
| `buildLoginHref(returnTo)` | `/login?next=<encoded>` when `returnTo` is safe, otherwise plain `/login`. |
| `markSignOutRedirect()` / `resolveGuardLoginHref(returnTo)` | One-shot marker set by `LogoutButton` so the guard redirect caused by an explicit sign-out lands on plain `/login`, without a `next` pointing back at the workspace the user just left. The marker expires after 5 seconds if no guard consumes it. Later visits to protected pages keep the normal `/login?next=…` behavior. |

`getSafeReturnPath` accepts a value only when it:

1. is a string of 1–2048 characters after trimming;
2. starts with a single `/` (so `https://evil.example/...`, `//evil.example/...`, and scheme-only values are rejected);
3. contains no backslash (`\`) or ASCII control characters (`\u0000`–`\u001f`, `\u007f`);
4. parses with a placeholder origin and resolves to that same origin (rejecting protocol-relative or malformed URLs);
5. has a pathname inside `/patient`, `/operator`, or `/admin` — which excludes `/login`, `/register`, `/unauthorized`, `/api/...`, the public pages, and cross-role paths.

`buildLoginHref` applies the same validation, so a protected page can never produce an open redirect or a loop back to an auth page. `getPostLoginDestination` additionally requires the path's workspace role to equal the authenticated user's role, so a patient who follows a link with `next=/admin` still lands on `/patient/dashboard`.

Redirect behavior summary:

| Trigger | Destination |
| --- | --- |
| Guest opens a protected workspace URL | `router.replace("/login?next=<encoded safe path+query>")`; direct `/patient?tab=care` becomes `/login?next=%2Fpatient%3Ftab%3Dcare` |
| Guest opens `/patient` or the `/operator/dashboard`, `/admin/dashboard` aliases | 307 to `/patient/dashboard`, `/operator`, or `/admin`, then the row above |
| Login succeeds | Safe same-role `next`, else the role's dashboard home |
| Signed-in user opens `/login` with safe same-role `next` | That same-role path (e.g. `/patient?tab=care`) |
| Signed-in user opens `/login` with unsafe or cross-role `next` | Role dashboard home (never an external URL, auth page, `/unauthorized`, or another role's workspace) |
| Signed-in user opens another role's workspace | `router.replace("/unauthorized")` |
| Authenticated request returns `401` | Token cleared; toast + redirect to `/login?next=…` (only when the current path is a workspace path; otherwise plain `/login`) |
| Explicit sign-out | Toast + `router.replace("/login")` with no `next` |
| Authenticated visitor opens `/register` | Existing register page panel with link to own workspace and sign-out control |
| Already on `/login` when a session expires | Stays on `/login` (no redirect loop); inline session-expired alert |

Session-expired handling is implemented in `AppProviders` (toast + return-aware redirect) and `AuthProvider` (`unauthenticated` state with `SESSION_EXPIRED_MESSAGE`). `POST /auth/login` and `POST /auth/register` use `skipAuth: true`, so a wrong-password `401` never triggers the session-expired flow.

### 8.5 `/unauthorized` page

`src/app/unauthorized/page.tsx` is a standalone route outside all role layouts, so redirecting to it can never loop through a guard. Metadata is `Access denied` with `robots: { index: false, follow: false }`. It renders:

- CareSync header with `Logo` (links home) and a "Restricted area" badge, plus a short trust footer.
- A card with a warning icon, "Error 403 · Restricted area" eyebrow, `h1` "Access denied", and an explanation that adapts to the current auth state:
  - signed-in patient / operator / admin: states the role and explains the page belongs to a workspace that role cannot access;
  - guest: explains there is no permission and invites signing in with an account that has access;
  - while a session is resolving: a neutral checking-account message.
- "Signed in as {role}" line when authenticated.
- **Back to dashboard**: `ROLE_META[role].homePath` for the authenticated role, or `/login` for guests.
- **Go home**: `/` (public landing page).
- Responsive layout verified with no horizontal overflow at 390px and 1280px.

### 8.6 Logout flow

`LogoutButton` (`src/components/auth/logout-button.tsx`) is reusable and currently rendered by `DashboardAccount` in every workspace header. It works as follows:

1. Ignore clicks while a sign-out is already pending (ref guard + `disabled`/`aria-busy` + "Signing out…" spinner label).
2. `markSignOutRedirect()` arms the one-shot plain-login marker.
3. `await useAuth().logout()`:
   - sends `POST /api/v1/auth/logout` with the bearer token when a token exists; the stateless backend replies `200 { revoked: false }`;
   - swallows network/server errors so logout always succeeds locally;
   - in `finally`, clears the in-memory token and sets the provider state to unauthenticated. If the logout request returned `401` (the token was already invalid/expired), the API client's `SESSION_EXPIRED` feedback is preserved instead of being overwritten.
4. `router.replace("/login")` plus a "Signed out" toast. The active guard redirects to plain `/login` as well (the marker makes both destinations agree), so no `next` parameter is left behind.
5. Because both the logout navigation and the guard redirect use `replace`, the protected page is removed from the current history entry. Pressing browser Back returns to earlier entries (for example `/unauthorized` or a guarded workspace URL); any guarded URL re-runs the guard with no token and redirects to `/login?next=…`, so protected content is never shown. Cross-document back navigation reloads the app with no in-memory token for the same result.
6. If the request fails offline, the local session is still cleared and the login page is reached; the catch branch shows an honest "Signed out on this device" message without leaking error details.

### 8.7 Session persistence and edge cases

| Situation | Behavior |
| --- | --- |
| Refresh while signed in | Access token is only in module memory, so reload starts unauthenticated. A protected URL shows the guard's loading state (never protected content), then redirects to `/login?next=<path>`; no `GET /auth/me` is sent because there is no token, and no refresh loop exists. |
| Direct visit to a protected URL | Same as guest: guard loading state, then `/login?next=…`; no `/auth/me` request. |
| New browser tab | New tabs have separate JS memory; even in the same browser profile there is no token in storage/cookies, so the protected URL redirects to `/login?next=…` while the original tab keeps its session. |
| Backend rejects session (suspended account, expired/tampered token, role changed) | Any authenticated request returning `401` clears the token once, emits a session-expired event, shows the toast, sets `SESSION_EXPIRED_MESSAGE`, and redirects to `/login` (for example, clicking Sign out with a suspended account sends `POST /auth/logout`, gets `401`, clears local state, lands on `/login`, and shows the inline + toast session-expired feedback). Revisiting a protected URL afterwards is blocked with `/login?next=…`. |
| Logout then Back | Current entry replaced with `/login`; Back never reveals protected content (Section 8.6). |
| Repeated navigation between workspaces | Guards re-evaluate each activation; no one-shot latch, no stuck loading screen, no redirect loop. |
| Fast Refresh / provider remount with a token still in memory | `AuthProvider` validates the token once with `GET /auth/me`; guards show `AuthLoading` until that finishes. |
| `next` in `/login` is hostile or cross-role | Rejected by `getSafeReturnPath` / `getPostLoginDestination`; falls back to the role dashboard home. |

### 8.8 Verification (Part 03D)

> **Historical record:** the checks below were run when `/patient` was the patient workspace placeholder. Part 05A moved the patient home to `/patient/dashboard` and added the `/patient` → `/patient/dashboard` 307 redirect; the Part 05A guard verification (guest, patient, operator, admin, session expiry, logout, `/patient` redirect chain) is recorded in [`patient-dashboard.md`](patient-dashboard.md) Section 8.

Environment: production build (`npm run build` + `npm run start`), Express API on `:5001` using the isolated `caresync_part03b_verify` database, and a seeded active `patient`, `operator`, and `admin` account (removed after testing). Headless Chrome was driven over the DevTools Protocol against the real backend; no route mocks were used.

Checks passed (`75/75` automated assertions plus a separate new-tab check):

- Guest `/patient`, `/operator`, `/admin` each redirect to `/login?next=<encoded path>`; the login form is shown and the protected content is never present in the DOM or observed by a MutationObserver; no `GET /auth/me` is sent.
- `/patient/dashboard`, `/operator/dashboard`, `/admin/dashboard` return HTTP `307` to `/patient`, `/operator`, `/admin` (`curl`) and client-side navigation resolves to the canonical workspace root.
- Patient login with `next=/patient?tab=care` lands on `/patient?tab=care`; dashboard header shows the backend user name and Sign out; no `accessToken`/`passwordHash` appears in the DOM payload, and `localStorage`, `sessionStorage`, and `document.cookie` stay empty.
- Signed-in unsafe `next` values — `https://evil.example/phish`, `//evil.example/phish`, `/admin`, `/login`, `/unauthorized`, `/%5C%5Cevil.example` — all settle on `/patient` with no query; a safe same-role `next` is still honored.
- Patient → `/admin` and `/operator` → `/unauthorized` with the Patient-role explanation, "Back to dashboard" → `/patient`, "Go home" → `/`; protected content never renders.
- Operator login lands on `/operator`; `/operator/dashboard` → `/operator`; operator → `/admin` and `/patient` → `/unauthorized` with the Operator explanation and "Back to dashboard" → `/operator`.
- Admin login lands on `/admin`; `/admin/dashboard` → `/admin`; admin → `/patient` and `/operator` → `/unauthorized` with the Administrator explanation and "Back to dashboard" → `/admin`.
- Invalid session: suspending the patient account and clicking Sign out produces a real `401` from `POST /auth/logout`, clears protected content, lands on plain `/login`, and shows both the inline "Your session has expired" alert and the toast. Revisiting `/patient` is blocked with `/login?next=%2Fpatient`.
- Logout: exactly one `POST /auth/logout` returning `200`; plain `/login` URL with no `next`; no token left in storage/cookies; the protected content is gone; a later visit to `/admin` redirects to `/login?next=%2Fadmin`; multiple browser Back steps never expose protected content.
- Refresh: reloading `/operator` ends the in-memory session and redirects to `/login?next=%2Foperator`; no protected flash, no `GET /auth/me`, no redirect loop; reloading `/login` stays on `/login` with no API calls.
- New tab: while a patient tab is signed in, visiting `/patient` in a second tab redirects to `/login?next=%2Fpatient`, shows the login form, and sees no protected content; storage and cookies remain empty and the first tab stays signed in.
- `/unauthorized`: Access denied heading, guest explanation, CareSync branding, guest "Back to dashboard" → `/login`, "Go home" → `/`, and no horizontal overflow at 390px or 1280px.

Static checks run on the final code: `npx tsc --noEmit`, `npm run lint` (ESLint), and `npm run build` (Next.js 16 production build). All pass. Route output at the time: `/`, `/_not-found`, `/admin`, `/design-system`, `/icon.svg`, `/login`, `/operator`, `/patient`, `/register`, `/unauthorized`. (Since Part 05A the build output lists `○ /patient/dashboard` instead of `/patient`, which is now a `next.config.ts` 307 redirect.)

**Known limitations / not implemented in Part 03D**

- Part 03D shipped only the three workspace roots; sidebar destinations for future child routes return `404` until their feature stages add pages. (Since then Part 05A added `/patient/dashboard`, Part 05B added `/patient/book-appointment/[doctorId]`, and Part 05C added `/patient/appointments` and `/patient/appointments/[id]`; remaining child routes such as `/patient/profile`, `/patient/payments`, `/operator/appointments`, and `/admin/users` still return `404`.)
- No refresh-token flow, cookie session, or server-side token revocation exists in the backend; logout is a local wipe plus a stateless acknowledgement, and the JWT remains valid until `exp` if it was leaked elsewhere.
- Login rate limiting is in-memory on the backend (10 requests per 15 minutes per IP in the current implementation); tests should account for it.

---

## 9. Environment variables

Only one client variable is needed, and it already exists in `client/.env.example`:

| Variable                   | Required | Default                        | Purpose                                              |
| -------------------------- | -------- | ------------------------------ | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | No       | `http://localhost:5001/api/v1` | Base URL of the CareSync API, including `/api/v1`.   |

Rules:

- Never add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or any other secret to client env files. JWT signing and verification happen only in `server/`.
- `NEXT_PUBLIC_*` values are embedded in the browser bundle at build time; rebuild after changing them.

---

## 10. Security considerations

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

## 11. Backend changes required for HttpOnly cookie sessions

To move from in-memory-only JWTs to secure persistent sessions, the backend should add:

1. **Refresh endpoint and token** — e.g. `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` that issue/rotate/revoke a refresh token stored hashed server-side (collection or Redis) with expiry and revocation.
2. **HttpOnly cookie transport** — set the refresh token in an `HttpOnly; Secure; SameSite=Strict|Lax; Path=/api/v1/auth` cookie (and optionally the access token, or keep the access token in memory returned by refresh/login). Use `SameSite=None; Secure` only if cross-site deployment requires it.
3. **CORS credentials** — enable `CORS_CREDENTIALS=true` with an explicit `CORS_ORIGIN` allow-list (never `*`), and add CSRF protection (double-submit token or custom header) for cookie-authenticated state-changing endpoints.
4. **Logout revocation** — `POST /auth/logout` should clear the cookie and revoke the stored refresh token; consider a `tokenVersion` claim on users for immediate access-token invalidation.
5. **Contract docs update** — update `server/docs/authentication.md` with the new request/response shapes and cookie behavior.

Once those exist, the client would switch `apiClient` to `withCredentials: true`, call `/auth/refresh` on startup, keep the access token in memory only, and remove the "reload ends session" limitation. The client validates in-memory tokens via `/auth/me` at mount by design, and the refresh flow should follow that same single-flight, no-loop pattern.

No backend files were changed in this task.

---

## 12. Next step

Remaining dashboard feature stages, starting with the pages referenced by the existing role navigation (for example `/patient/profile`, `/patient/payments`, `/operator/appointments`, `/admin/users`). The patient dashboard was added in Part 05A at `/patient/dashboard` ([`patient-dashboard.md`](patient-dashboard.md)); booking was added in Part 05B ([`appointment-booking.md`](appointment-booking.md)); patient appointments (listing, details, cancellation) were added in Part 05C ([`patient-appointments.md`](patient-appointments.md)). New pages placed under the `(patient)`, `(operator)`, or `(admin)` route groups automatically inherit the matching `RoleGuard` layout; any new API endpoint they call must also enforce `authenticate` and `authorize(...roles)` on the server. Password reset and email verification remain deferred until the backend exposes endpoints for them. The current login, registration, guard, and logout flows require no backend changes.
