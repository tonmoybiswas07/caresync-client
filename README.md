# CareSync Client

Next.js (App Router) frontend for **CareSync — Next-Gen Telehealth & Specialist Care Booking**.

This package contains the frontend foundation and design system plus the authentication system: routing, theme tokens, shadcn/ui primitives, shared, healthcare, form, and dashboard components, public navigation, providers, validation schemas, a centralized API client wired to the real CareSync backend, and an `AuthProvider` / `useAuth()` layer backed by the verified auth endpoints. The **public homepage (`/`)** is implemented as a statically prerendered shell with doctor search, live specialties and featured doctors from the public API, how-it-works, benefits, an appointment CTA, and an auth-aware public navbar and footer (see [`docs/homepage.md`](docs/homepage.md)). The **public doctor directory (`/doctors`)** is the URL-driven listing and search page: statically prerendered shell + client island, real server-side search, filters, sorting and pagination over `GET /api/v1/doctors`, with loading, empty, error/retry and out-of-range states (see [`docs/doctors.md`](docs/doctors.md)). The **public doctor details page (`/doctors/[id]`)** is a dynamic route with doctor-specific metadata, profile header, qualifications/experience/fee/bio, languages and clinic affiliations, real published availability, loading/error/not-found states, and an auth-aware booking card that safely redirects guests to login with a return path and routes signed-in patients to the booking page (see [`docs/doctor-details.md`](docs/doctor-details.md)). The **patient appointment booking page (`/patient/book-appointment/[doctorId]`)** is a patient-only flow backed by real API data: doctor summary, backend-confirmed UTC date calendar, time slots for the chosen day, read-only session patient details with React Hook Form + Zod reason/symptoms fields, a review summary with Confirm, and a confirmation screen rendered only after `POST /api/v1/appointments` returns 201 with the real appointment (see [`docs/appointment-booking.md`](docs/appointment-booking.md)). The **patient dashboard (`/patient/dashboard`)** is a patient-only page backed by real API data: a welcome header, appointment statistics computed from the complete paginated `GET /api/v1/appointments/me` sweep, upcoming and recent appointments (with loading skeletons, empty, error + retry states, and a read-only View Details dialog), a profile summary, quick actions, and clearly disabled "coming soon" navigation items for pages that do not exist yet (see [`docs/patient-dashboard.md`](docs/patient-dashboard.md)). The **login**, **patient registration**, **access-denied (`/unauthorized`)**, the patient dashboard, and the **protected operator / admin placeholder workspaces** are implemented on top of it, with role-based route guards, safe return-path redirects, and logout. Feature pages inside the workspaces (appointments list, profiles, user management, etc.) and payments are intentionally **not** implemented yet — there are no mock users, fake records, or placeholder credentials in this codebase.

- **Framework:** Next.js 16.5.3 (App Router, React 19, Turbopack) with Cache Components and Partial Prefetching enabled
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS v4 + shadcn/ui (Base UI) + Lucide icons
- **Motion:** Framer Motion (respects `prefers-reduced-motion`)
- **Forms & validation:** React Hook Form + Zod (+ `@hookform/resolvers`)
- **Data:** Axios (single shared instance) + Sonner for toasts
- **Docs:** [`docs/design-system.md`](docs/design-system.md) · [`docs/authentication.md`](docs/authentication.md) · [`docs/homepage.md`](docs/homepage.md) · [`docs/doctors.md`](docs/doctors.md) · [`docs/doctor-details.md`](docs/doctor-details.md) · [`docs/patient-dashboard.md`](docs/patient-dashboard.md) · [`docs/appointment-booking.md`](docs/appointment-booking.md)

> Next.js 16 has breaking changes compared to older versions. See `AGENTS.md` and the bundled docs in `node_modules/next/dist/docs/` before adding routes or layouts.

---

## Requirements

- Node.js **20.9 or newer** (developed with Node 24)
- npm
- The CareSync API server running (see the [root README](../README.md) and `server/`)

## Installation

```bash
cd client
npm install
```

## Environment configuration

Copy the example file and adjust if needed:

```bash
cp .env.example .env.local
```

| Variable                   | Required | Default                              | Description                                                            |
| -------------------------- | -------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | No       | `http://localhost:5001/api/v1`       | Base URL of the CareSync API **including** the `/api/v1` prefix.       |

Notes:

- `.env.local` (and `.env`) are git-ignored. Only `.env.example` is committed.
- The configured URL must be a valid `http://` or `https://` URL. A trailing slash is stripped automatically. When the variable is unset or empty the local default is used; a malformed value fails fast with a clear error during startup/build instead of silently calling the wrong host.
- `NEXT_PUBLIC_*` values are embedded in the browser bundle at build time — **rebuild** after changing them, and never put secrets, tokens, or credentials in them.
- The default port `5001` matches `server/.env.example` (`PORT=5001`). API routes are mounted under `/api/v1` in `server/src/routes/index.ts`.

## Scripts

Run from `client/`:

| Script              | Description                                              |
| ------------------- | -------------------------------------------------------- |
| `npm run dev`       | Start the development server at `http://localhost:3000`  |
| `npm run build`     | Production build (`.next/`)                              |
| `npm run start`     | Serve the production build                               |
| `npm run lint`      | ESLint                                                   |
| `npm run typecheck` | Generate Next.js route types and run `tsc --noEmit`      |

Root convenience scripts (`npm run dev:client`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run check`) are documented in the [root README](../README.md).

## Connecting to the backend

1. Start the API from `server/` (default `http://localhost:5001`). It must be configured with `MONGODB_URI`, `CORS_ORIGIN=http://localhost:3000`, and `JWT_ACCESS_SECRET` (see `server/.env.example`).
2. Start the client with `npm run dev` and open `http://localhost:3000`.
3. Open `http://localhost:3000`. The homepage's **Specialties** and **Featured Doctors** sections load live data from `GET /api/v1/departments` and `GET /api/v1/doctors` after mount, each with its own skeleton, empty, and error/retry state. Submitting the doctor search navigates to `/doctors?search=…&specialization=…`, where the **public doctor directory** loads results from `GET /api/v1/doctors` and its filter options from `GET /api/v1/departments` and `GET /api/v1/clinics` (all unauthenticated public calls). No API calls are made during prerender or build.

The browser calls the API directly and must be allowed by the server's `CORS_ORIGIN` allow-list. Access control for protected endpoints is enforced by the backend; the client only stores and attaches the access token it is given.

## Folder structure

```text
client/
├── docs/
│   ├── design-system.md              # Tokens, typography, components, navigation, accessibility
│   ├── authentication.md             # Auth contract, token strategy, provider, error mapping, backend gaps
│   ├── homepage.md                   # Public homepage: sections, API integration, navigation, dependencies
│   ├── doctors.md                    # Public doctor directory (/doctors): URL contract, filters, states, verification
│   ├── doctor-details.md             # Public doctor details (/doctors/[id]): profile, availability, booking entry, verification
│   ├── patient-dashboard.md          # Patient dashboard (/patient/dashboard): data loading, stats, sections, states, verification
│   └── appointment-booking.md        # Patient booking (/patient/book-appointment/[doctorId]): slots, form, errors, confirmation, verification
├── src/
│   ├── app/
│   │   ├── (public)/                 # Public route group (homepage, doctor directory/details + dev-only preview, no auth guard)
│   │   │   ├── layout.tsx            # PublicNavbar + main + PublicFooter
│   │   │   ├── page.tsx              # Public homepage (static shell + client data islands)
│   │   │   ├── doctors/page.tsx      # Public doctor directory /doctors (static shell + DoctorDirectory island)
│   │   │   ├── doctors/[id]/page.tsx # Public doctor details /doctors/[id] (metadata + shell + DoctorDetails island)
│   │   │   └── design-system/        # Dev-only component preview (404 in production)
│   │   ├── (auth)/                   # Auth route group: layout, shared brand panel, login/, register/
│   │   ├── (patient)/
│   │   │   ├── layout.tsx            # RoleGuard(["patient"]) → DashboardLayout role="patient"
│   │   │   └── patient/
│   │   │       ├── dashboard/page.tsx  # Patient dashboard (/patient/dashboard); /patient 307-redirects here
│   │   │       └── book-appointment/[doctorId]/page.tsx  # Patient appointment booking (/patient/book-appointment/[doctorId])
│   │   ├── (operator)/
│   │   │   ├── layout.tsx            # RoleGuard(["operator"]) → DashboardLayout role="operator"
│   │   │   └── operator/page.tsx     # Placeholder workspace
│   │   ├── (admin)/
│   │   │   ├── layout.tsx            # RoleGuard(["admin"]) → DashboardLayout role="admin"
│   │   │   └── admin/page.tsx        # Placeholder workspace
│   │   ├── unauthorized/             # Standalone /unauthorized access-denied page + panel
│   │   ├── layout.tsx                # Root layout: metadata, providers
│   │   ├── loading.tsx               # Global loading UI
│   │   ├── error.tsx                 # Route error boundary
│   │   ├── global-error.tsx          # Root error boundary
│   │   ├── not-found.tsx             # Custom 404 with public chrome
│   │   ├── globals.css               # Tailwind v4 tokens, font stacks, shadows, base styles
│   │   └── icon.svg                  # Favicon
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives (Base UI) + sonner
│   │   ├── layout/                   # PublicNavbar, PublicFooter
│   │   ├── auth/                     # ProtectedRoute, RoleGuard, AuthLoading, LogoutButton
│   │   ├── dashboard/                # DashboardSidebar, DashboardHeader, DashboardAccount, DashboardLayout, MobileDashboardNavigation, Breadcrumbs
│   │   ├── shared/                   # Logo, PageHeader, SectionHeading, FormField, StatusBadge, SearchInput, PaginationControls, ConfirmDialog, ResponsiveContainer, ApiStatusCard, PortalPlaceholder
│   │   ├── feedback/                 # LoadingSpinner, LoadingSkeleton, EmptyState, ErrorState
│   │   ├── healthcare/               # DoctorCard, DoctorAvatar, DoctorRating, SpecializationBadge, AppointmentStatusBadge, AppointmentCard, ConsultationFee, DashboardStatCard
│   │   ├── forms/                    # FormInput, FormPasswordInput, FormSelect, FormTextarea, SubmitButton
│   │   ├── doctors/                  # DoctorDirectory, DoctorFilters, DoctorCardSkeleton/DoctorResultsSkeleton/DoctorDirectorySkeleton, doctor details sections
│   │   ├── booking/                  # AppointmentBooking, DoctorBookingSummary, AppointmentDatePicker, TimeSlotSelector, PatientInformationForm, BookingSummary, BookingConfirmation, BookingSkeleton
│   │   ├── patient-dashboard/        # PatientDashboard, UpcomingAppointments, RecentAppointments, PatientProfileSummary, QuickActions, AppointmentDetailsDialog, DashboardSkeleton
│   │   └── home/                     # HeroSection, DoctorSearch, SpecialtySection, SpecialtyCard, SpecialtyIcon, FeaturedDoctorsSection, HowItWorksSection, BenefitsSection, AppointmentCta
│   ├── config/                       # Env validation and site metadata
│   ├── constants/                    # Routes, role navigation, role metadata, typography, appointment display metadata
│   ├── hooks/                        # useApiHealth, useAsyncResource, useHash, useHydrated, useSignOut
│   ├── lib/
│   │   ├── api/                      # Axios client, interceptors, ApiError, response guards
│   │   ├── auth/                     # In-memory token store, session-expired events, safe auth errors, redirect/return-path validation
│   │   ├── booking.ts                # Booking UTC calendar/availability helpers, RHF/Zod patient schema, payload builder, booking error classifier
│   │   ├── doctor-search.ts          # `/doctors` URL contract: param names/limits, buildDoctorsHref, parseDoctorsSearchParams, buildDoctorProfileHref
│   │   ├── format.ts                 # formatCurrency, formatDate, formatTime, formatTimeRange, getInitials, humanizeEnum
│   │   ├── home-navigation.ts        # Homepage fragment navigation helpers
│   │   ├── patient-dashboard.ts      # Patient dashboard stats, active-status buckets, sorting, clinic resolution
│   │   └── utils.ts                  # cn() helper
│   ├── providers/                    # AppProviders (MotionConfig, TooltipProvider, AuthProvider, Toaster)
│   ├── schemas/                      # Zod schemas mirroring backend auth validation
│   ├── services/                     # Typed API service functions (health, auth, doctor, department, clinic, appointment, patient-dashboard)
│   └── types/                        # API envelope, role, UI, appointment, doctor, department, and clinic types
├── .env.example
├── components.json                   # shadcn/ui configuration
├── next.config.ts
└── package.json
```

## Design system

The UI is built on a small, healthcare-focused design system. Full documentation — color tokens with contrast rationale, the typography scale, component APIs, usage examples, breakpoints, and navigation configuration — is in [`docs/design-system.md`](docs/design-system.md).

- **Tokens:** `src/app/globals.css` defines the palette (`Primary #0D9488`, `Secondary #2563EB`, `Background #F8FAFC`, `Foreground #0F172A`, `Surface #FFFFFF`, `Success #16A34A`, `Warning #D97706`, `Destructive #DC2626`, `Muted #64748B`, `Border #E2E8F0`) plus accessible `-strong`, `-subtle`, and `-subtle-foreground` companions as CSS variables exposed to Tailwind v4 via `@theme inline`. Solid fills and small text use the `-strong` shades so text meets WCAG AA.
- **Typography:** no external font requests. Sorted stacks in `@theme` prefer a locally installed Inter and fall back to system UI fonts. Shared class strings live in `src/constants/typography.ts`.
- **Fonts removed from build:** `next/font/google` is not used, so production builds never depend on fetching fonts at build time.
- **Components:** shadcn/ui primitives in `components/ui`, shared components in `components/shared` and `components/feedback`, presentational healthcare cards and badges in `components/healthcare`, React Hook Form field wrappers in `components/forms`, public homepage sections in `components/home`, the public doctor directory and details page in `components/doctors` (`DoctorDirectory`, `DoctorFilters`, `DoctorProfileHeader`, `DoctorInformation`, `DoctorAvailability`, `BookingCard`, `DoctorNotFound`, skeletons), the patient booking flow in `components/booking` (`AppointmentBooking`, `DoctorBookingSummary`, `AppointmentDatePicker`, `TimeSlotSelector`, `PatientInformationForm`, `BookingSummary`, `BookingConfirmation`, `BookingSkeleton`), public chrome in `components/layout`, and role-aware dashboard chrome in `components/dashboard`.
- **Navigation:** public links, auth links, footer links, and the patient / operator / admin dashboard menus are configured centrally in `src/constants/navigation.ts`; all paths live in `src/constants/routes.ts`. Navigation components perform no authentication; the API enforces access control.
- **Dev preview:** `/design-system` renders every token and component for local inspection. It calls `notFound()` when `NODE_ENV === "production"` (returns 404 in production builds) and is noindexed. It is not linked from the public site.
- **Homepage data:** the Specialties and Featured Doctors sections are rendered from live `GET /api/v1/departments` and `GET /api/v1/doctors` responses only; see [`docs/homepage.md`](docs/homepage.md).
- **Doctor directory data:** `/doctors` renders results from live `GET /api/v1/doctors` (server-side search, filters, sort and pagination, `limit=9`) and its filter options from `GET /api/v1/departments` and `GET /api/v1/clinics`; all state lives in the URL, and loading / empty / error+retry / out-of-range states are handled explicitly. See [`docs/doctors.md`](docs/doctors.md).
- **Booking data:** `/patient/book-appointment/[doctorId]` uses only live endpoints — public `GET /api/v1/doctors/:id` and the paginated public `GET /api/v1/doctors/:doctorId/slots` (all upcoming pages to derive selectable dates, then `?date=YYYY-MM-DD` for the chosen UTC day) and authenticated `POST /api/v1/appointments` with the body allow-listed to `slotId` plus optional trimmed `reasonForVisit` / `symptoms`. The confirmation renders real values from the 201 response; there is no mock availability, price, or fake confirmation. See [`docs/appointment-booking.md`](docs/appointment-booking.md).
- **No fake data:** healthcare cards are presentational and accept typed props; the preview uses obvious placeholder labels (`Doctor name`, `Metric label`, `Sample action`), and nothing in the client contains mock patients, doctors, appointments, or credentials.
- **Forms foundation:** React Hook Form + Zod field wrappers (`FormInput`, `FormPasswordInput`, `FormSelect`, `FormTextarea`) with accessible labels, descriptions, required indicators, error association, and a loading `SubmitButton`. The login and patient registration forms are built on these wrappers and `src/schemas/auth.ts`.

## API client

All requests go through the single Axios instance in `src/lib/api/client.ts`:

- `baseURL` comes from `env.apiBaseUrl` (`NEXT_PUBLIC_API_BASE_URL`), timeout 15s, JSON headers, `withCredentials: false`.
- **No automatic retries** and **no console logging** of requests, tokens, or payloads.
- **JWT hook:** the request interceptor attaches `Authorization: Bearer <token>` when an access token is present. Pass `skipAuth: true` in the request config for login/register and public probes so no token is sent and a `401` does not trigger a session-expired event.
- **Session handling:** the access token lives in browser memory only (`src/lib/auth/session.ts`) — it is never written to `localStorage`, `sessionStorage`, or cookies, and the store is a no-op during SSR. On a `401` for an authenticated request, the token is cleared once and `notifySessionExpired()` fires; `AuthProvider` moves to `unauthenticated` with session-expired feedback, and `AppProviders` shows a Sonner toast and redirects to `/login` (keeping a validated `next` return path when the visitor was on a protected workspace route). A full page reload, a new tab, or a direct protected URL therefore starts a new signed-out session (a protected URL is sent to `/login?next=…`) because the backend has no refresh endpoint or HttpOnly cookie flow yet.
- **Normalized errors:** failures reject with `ApiError` (`src/lib/api/errors.ts`) carrying `message`, `status`, `code`, `kind`, `details`, `isRetryable`, `isUnauthorized` / `isForbidden` / `isNotFound` / `isConflict` / `isValidation` / `isServer`, and `fieldErrors` for `422` responses. Statuses `401`, `403`, `404`, `409`, `422`, and `5xx`, plus timeouts, network failures, cancellations, and unexpected payloads are all mapped into this single shape.
- **Response envelope:** success responses follow `{ success: true, message, data, meta }` and are validated by guards in `src/lib/api/guards.ts` before resolving. `apiRequest<TData, TMeta>()` unwraps the envelope; `apiClient` exposes the raw Axios instance.

Example service (`src/services/health.service.ts`):

```ts
import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { HealthReport } from "@/types/api";

const report = await apiRequest<HealthReport>({ url: "/health", method: "GET", skipAuth: true });
```

### Auth foundation

Full details, verified backend contract, error mapping table, and backend cookie/refresh requirements are in [`docs/authentication.md`](docs/authentication.md).

- **Service:** `src/services/auth.service.ts` implements only verified endpoints through the shared API client — `login` (`POST /auth/login`), `register` (`POST /auth/register`), `getCurrentUser` (`GET /auth/me`), and `logout` (`POST /auth/logout`). There is no fake refresh function: the backend exposes no refresh endpoint or refresh token.
- **Provider / hook:** `AuthProvider` (`src/providers/auth-provider.tsx`) exposes `useAuth()` with `status`, `user`, `role`, `error`, `pendingAction`, flags (`isAuthenticated`, `isLoading`, `isInitializing`, `isLoggingIn`, `isRegistering`, `isLoggingOut`), and actions (`login`, `register`, `logout`, `refreshUser`, `clearError`). It makes no request on mount unless an in-memory token exists, then validates it with one `GET /auth/me` call; there is no retry or refresh loop.
- **Registration does not sign in:** `/auth/register` returns `{ user }` only (public role `patient`, no token, no email-verification step), so `register()` leaves the current session untouched. `/register` sends the patient to `/login?registered=1` after success, where the login page confirms the account is ready.
- **Token storage:** the access JWT stays in browser memory. On reload the session ends until the backend adds HttpOnly cookie + refresh support. `logout()` always clears local state even if the stateless logout request fails.
- **Safe errors:** `src/lib/auth/errors.ts` maps normalized `ApiError`s to fixed, user-safe messages and sanitized field errors; `login`/`register` reject with `AuthRequestError` (`.feedback`, original error kept as `cause` only). Raw server messages and stacks are never displayed.
- **Types and schemas:** `src/types/auth.ts`, `src/constants/roles.ts`, and `src/schemas/auth.ts` share the backend's role names (`patient`, `operator`, `admin`) and login/register validation rules so the auth forms match the API.
- **Guards and redirects:** `src/components/auth/` exports `ProtectedRoute` (authentication gate with `AuthLoading`), `RoleGuard` (composes it with a runtime role check → `/unauthorized`), `AuthLoading`, and `LogoutButton`. `src/lib/auth/redirect.ts` validates return paths (`next`) so only safe, app-relative paths inside the signed-in role's own workspace are honored; everything else falls back to the role's dashboard home. `AppProviders` also reacts to session expiry, and the login page resumes a safe `next` path after sign-in.
- **Logout:** `LogoutButton` is shown in every workspace header via `DashboardAccount`. It calls `useAuth().logout()` (best-effort `POST /auth/logout`, then always clears local token/state), guards against duplicate clicks, redirects to plain `/login`, and clears session feedback safely. Back navigation after logout never reveals protected content.
- **Role-based access control details, route matrix, and verification results:** see [`docs/authentication.md`](docs/authentication.md) Section 8.

## Role architecture

| Route group  | Paths                                 | Current state                                                                                       |
| ------------ | ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `(public)`   | `/`                                   | Public homepage — hero, doctor search, live specialties, featured doctors, how it works, benefits, CTA (see `docs/homepage.md`) |
| `(public)`   | `/doctors`                            | Public doctor directory (Part 04B) — URL-driven search, filters, sort, pagination and loading/empty/error states over the live public doctors API (see `docs/doctors.md`) |
| `(public)`   | `/doctors/[id]`                       | Public doctor details (Part 04C) — profile header, information sections, real availability, auth-aware booking card, loading/error/not-found/invalid-id states (see `docs/doctor-details.md`) |
| `(public)`   | `/design-system`                      | Dev-only component preview — returns 404 in production builds                                       |
| `(auth)`     | `/login`, `/register`                 | Sign-in and patient registration (shared branded card layout); signed-in visitors are redirected    |
| —            | `/unauthorized`                       | Standalone access-denied page (`noindex`); role-aware "Back to dashboard" and "Go home"             |
| `(patient)`  | `/patient/dashboard`                  | Protected by `RoleGuard(["patient"])` → `DashboardLayout role="patient"` + patient dashboard (Part 05A, see `docs/patient-dashboard.md`); `/patient` 307-redirects here |
| `(patient)`  | `/patient/book-appointment/[doctorId]` | Protected by `RoleGuard(["patient"])` → `DashboardLayout role="patient"` + appointment booking flow (Part 05B, see `docs/appointment-booking.md`) |
| `(operator)` | `/operator`                           | Protected by `RoleGuard(["operator"])` → `DashboardLayout role="operator"` + placeholder workspace  |
| `(admin)`    | `/admin`                              | Protected by `RoleGuard(["admin"])` → `DashboardLayout role="admin"` + placeholder workspace        |

- **Permissions:** a guest visiting any workspace URL is redirected to `/login?next=<safe path>`; an authenticated patient can only open `/patient` paths (the dashboard lives at `/patient/dashboard`), an operator only `/operator`, and an admin only `/admin`. A signed-in user who opens another role's workspace is sent to `/unauthorized`. An unknown runtime role is never trusted and also goes to `/unauthorized`. Roles come only from the backend-returned user (`useAuth()`), and the backend still enforces authorization on every API request.
- **Redirects:** `/patient` returns a `307` redirect to `/patient/dashboard` (the implemented patient dashboard); `/operator/dashboard` and `/admin/dashboard` return `307` redirects to `/operator` and `/admin` (all configured in `next.config.ts`).
- **Workspace chrome:** dashboard layouts render role-specific navigation from `DASHBOARD_NAVIGATION` (desktop sidebar from 1024px, mobile Sheet menu below it, sticky header with breadcrumbs) and show the signed-in user's name/email plus a Sign out button (`DashboardAccount` + `LogoutButton`). Patient navigation items whose pages do not exist yet (`My Appointments`, `My Profile`, `Payments`) render as disabled "Soon" items rather than broken links; the patient sidebar/mobile sheet also carries a Logout control.
- **Session behavior:** the session is kept in memory only. Refresh, a new tab, or a direct protected URL in a fresh tab sends the visitor to `/login?next=…` without flashing protected content and without `/auth/me` or refresh loops. A `401` ends the session safely with toast + inline feedback. Explicit logout sends the user to plain `/login` and clears local state even if the stateless logout call fails.
- **Missing pages:** future workspace routes (`/patient/appointments`, `/patient/profile`, `/patient/payments`, `/operator/appointments`, `/admin/users`, `/operator/availability`, …) are defined in `ROUTES` but are **not implemented** — they render the styled 404 and are not yet children of the guarded layouts. Add them under the matching route group so they inherit the `RoleGuard`.

Full route/protection matrix and verification notes: [`docs/authentication.md`](docs/authentication.md) Section 8.

## Deployment (Vercel preparation)

The client is a standard Next.js app and can be deployed to Vercel:

1. Import the repository (if the client lives in a subfolder, set **Root Directory** to `client`).
2. Framework preset: **Next.js**. Build command `npm run build`, install command `npm install`.
3. Add the environment variable `NEXT_PUBLIC_API_BASE_URL=https://<your-api-host>/api/v1` in the project settings (Production and Preview as needed). `NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing it.
4. Add the Vercel deployment origin(s) to the backend's `CORS_ORIGIN` allow-list (comma-separated, exact origins).
5. No secrets belong in this app — only the public API base URL.

This repository does not include any live deployment URLs or credentials.

## Current scope

Included:

- Route groups, root layout, global loading/error/404 states, `/unauthorized`, and role layouts guarded by `RoleGuard` around `DashboardLayout`
- Healthcare design system: palette and status tokens, typography scale, radius/shadow/elevation, focus/hover/disabled/loading conventions
- shadcn/ui (Base UI) primitives: Button, Input, Label, Textarea, Select, Checkbox, Radio Group, Card, Badge, Avatar, Dialog, Alert Dialog, Dropdown Menu, Sheet, Tabs, Table, Pagination, Skeleton, Separator, Tooltip, Alert
- Shared components: Logo, ResponsiveContainer, PageHeader, SectionHeading, FormField, StatusBadge, SearchInput, PaginationControls, ConfirmDialog (no `window.confirm`), EmptyState, ErrorState, LoadingSpinner, LoadingSkeleton
- Healthcare components: DoctorAvatar, DoctorRating, SpecializationBadge, ConsultationFee, AppointmentStatusBadge, PaymentStatusBadge, DoctorCard, AppointmentCard, DashboardStatCard
- Navigation: PublicNavbar (desktop + mobile Sheet, active indicators), PublicFooter, DashboardSidebar, DashboardHeader, MobileDashboardNavigation, Breadcrumbs, and centralized role navigation configs
- Forms foundation: React Hook Form + Zod field wrappers (text/email/password, select, textarea) with accessible labels/errors and a loading `SubmitButton`
- Dev-only `/design-system` preview page (404 in production) and [`docs/design-system.md`](docs/design-system.md)
- Centralized API client with normalized errors and in-memory JWT hooks
- Authentication foundation: typed auth contract (`src/types/auth.ts`), auth API service (`src/services/auth.service.ts`), safe error mapping (`src/lib/auth/errors.ts`), real `AuthProvider` / `useAuth()` with login, register, logout, current-user restore and session-expired handling, and [`docs/authentication.md`](docs/authentication.md)
- Providers: `AuthProvider`, TooltipProvider, Sonner toasts, Framer Motion reduced-motion config
- Zod schemas for login/register, React Hook Form + resolvers installed
- Login page (`/login`) and patient registration page (`/register`) wired to the live auth API, including field-level validation, password visibility toggles, API/network error handling, and the post-registration redirect to sign-in
- Protected routes and role-based access control: `ProtectedRoute`, `RoleGuard`, `AuthLoading`, and `LogoutButton` in `src/components/auth/`, safe return-path validation in `src/lib/auth/redirect.ts`, guarded patient/operator/admin layouts, role-aware `/unauthorized` page, `/patient` → `/patient/dashboard` and `/operator/dashboard`/`/admin/dashboard` → `/operator`/`/admin` 307 redirects, session-expired redirect with `next`, and header account summary + sign-out
- Public homepage (`/`): responsive hero with local Next.js Image, doctor search by name/specialty (`search` + `specialization` query parameters on the way to `/doctors`), live Specialties grid from departments, Featured Doctors from the public doctors API with loading/empty/error+retry states, How It Works, Why Choose CareSync, appointment CTA, and an auth-aware navbar/footer — see [`docs/homepage.md`](docs/homepage.md)
- Public doctor directory (`/doctors`): statically prerendered shell + URL-driven client island; real server-side search (debounced, 400 ms), all backend-supported filters (specialty from active departments, clinic from active clinics, availability, consultation fee range, experience range, minimum rating), all 8 sort orders, active filter chips with clear actions, pagination (`limit=9`, params preserved, focus moved to results), loading skeleton, friendly error state with retry, zero-doctor and filtered empty states, out-of-range page recovery, stale-response protection, responsive 1/2-column grid with a desktop sidebar and mobile filter disclosure, and shared `DoctorCard` + `DoctorCardActions` with the homepage — see [`docs/doctors.md`](docs/doctors.md)
- Public doctor details (`/doctors/[id]`): dynamic route with doctor-specific metadata (title, description, canonical, Open Graph/Twitter, noindex for missing/invalid doctors), breadcrumb, profile header with avatar fallback, real rating or "No reviews yet", qualifications, experience, fee and bio, About (languages, practice locations) and Professional information sections, real published availability from `GET /api/v1/doctors/:doctorId/slots` grouped by UTC day with times/modes/clinics/fees, loading skeletons, retryable doctor/availability error states, empty availability, invalid-id and not-found states, sticky desktop / stacked mobile booking card, guest → `/login?next=/patient/book-appointment/<id>` redirect, non-patient role warning, and direct patient navigation to the booking page — see [`docs/doctor-details.md`](docs/doctor-details.md)
- Patient appointment booking (`/patient/book-appointment/[doctorId]`): patient-only route inside `RoleGuard(["patient"])` + `DashboardLayout role="patient"`; doctor summary from `GET /api/v1/doctors/:id`; UTC month calendar with bounded navigation backed only by backend-confirmed dates (past/unavailable days disabled, loading/empty/error+retry states); per-day slots fetched after date selection with selected/unavailable states, date-change reset and error+retry; read-only session patient name/email/phone ("Not on file") with React Hook Form + Zod `reasonForVisit` (≤1000) and `symptoms` (≤2000); sticky summary with slot-fee override and disabled-reason hints; Confirm disabled until a derived available slot and valid form exist; `POST /api/v1/appointments` with allow-listed payload and duplicate-submit guard; 409 slot conflicts clear the selection, refresh availability, keep typed form values and ask for another slot; 400/422 field errors show alert + inline messages; 401 redirects to login with the booking `next`; 201 renders confirmation with the real appointment ID, doctor, date/time, mode, clinic, fee, real status/payment badges (`Pending`/`Unpaid` — never marked paid), payment note, View My Appointments → `/patient/dashboard`, and Back to doctor profile; returning to the page starts a fresh booking — see [`docs/appointment-booking.md`](docs/appointment-booking.md)
- Patient dashboard (`/patient/dashboard`): patient-only route inside `RoleGuard(["patient"])` + `DashboardLayout role="patient"`; "Welcome back, {name}" header with Book Appointment CTA → `/doctors`; four appointment statistics (`Total`, `Upcoming`, `Completed`, `Cancelled`) computed from a complete paginated `GET /api/v1/appointments/me` sweep (shown as `—` / "Unavailable right now" when the totals cannot be verified); Upcoming and Recent appointment sections resolving doctor name/specialty/clinic from public `GET /api/v1/doctors/:id` (deduplicated, honest "Doctor details unavailable" fallback) with loading skeletons, exact empty copy, friendly error + retry, and a read-only View Details dialog; profile summary from `useAuth()` with "Not provided" phone fallback (backend `User` has no phone field) and no Edit Profile action; quick actions and sidebar items for unimplemented pages rendered as disabled "Coming soon"; Logout in the sidebar/mobile sheet; `/patient` 307-redirects to `/patient/dashboard` — see [`docs/patient-dashboard.md`](docs/patient-dashboard.md)

Not included yet (planned for later stages):

- Payment initiation/processing for appointments: the booking page collects no payment and creates the appointment with the backend's real `unpaid` status; there is no payment UI or payment gateway redirect yet. A phone number on patient accounts also needs a backend `User` field (the booking form shows "Not on file")
- Password recovery and email verification (backend endpoints do not exist yet)
- Refresh-token flow, HttpOnly cookie sessions, and persistent login across reloads or new tabs (backend does not support these yet — see [`docs/authentication.md`](docs/authentication.md))
- Remaining patient feature pages (`/patient/appointments`, `/patient/profile`, `/patient/payments`) and the operator/admin feature modules and their child routes (verification, availability, appointments, user management, etc., such as `/operator/availability`, `/admin/users`); these paths currently return 404 and are marked "Coming soon" in the patient navigation
- `server/` changes (the backend was not modified in this stage)
