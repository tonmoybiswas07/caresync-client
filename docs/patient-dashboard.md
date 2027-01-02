# CareSync Patient Dashboard (`/patient/dashboard`)

Part 05A — the patient-only dashboard backed by real CareSync API data. The route lives at `src/app/(patient)/patient/dashboard/page.tsx` inside the existing `(patient)` route group, so it inherits `RoleGuard allowedRoles={["patient"]}` + `DashboardLayout role="patient"`. No backend change was made for this stage and no booking mutation was added.

> **Part 05C update:** the patient "My Appointments" page (`/patient/appointments`) and the dedicated appointment details/cancellation page (`/patient/appointments/[id]`) are now implemented — see [`patient-appointments.md`](patient-appointments.md). "My Appointments" is a real link in the dashboard sidebar and Quick Actions, the View Details buttons on Upcoming/Recent now navigate to the details page, and the read-only `AppointmentDetailsDialog` (with its props/state) was removed in Part 05C. The Part 05A verification record in Section 8 is historical and is annotated where those items were superseded.

| Piece | File | Why |
| --- | --- | --- |
| Route page | `src/app/(patient)/patient/dashboard/page.tsx` | Static metadata (`Patient Dashboard` → `Patient Dashboard · CareSync`) and the `PatientDashboard` client component |
| Dashboard orchestrator | `src/components/patient-dashboard/patient-dashboard.tsx` | Welcome section, statistics grid, quick actions, upcoming/recent sections, profile aside, loading skeleton selection |
| Sections | `upcoming-appointments.tsx`, `recent-appointments.tsx`, `patient-profile-summary.tsx`, `quick-actions.tsx`, `dashboard-skeleton.tsx` | Presentational sections; View Details links navigate to the dedicated details page at `/patient/appointments/[id]` (the old `appointment-details-dialog.tsx` was removed in Part 05C) |
| Pure helpers | `src/lib/patient-dashboard.ts` | Active-status list, stats calculation, sorting, clinic resolution, mapping to `AppointmentSummary` |
| API services | `src/services/appointment.service.ts`, `src/services/patient-dashboard.service.ts` | Paginated `GET /appointments/me` sweep + public doctor resolution |
| Types | `src/types/appointment.ts` | Added raw `AppointmentRecord` returned by the API |

Reused design-system pieces: `DashboardLayout` / `DashboardSidebar` / `DashboardHeader` / `MobileDashboardNavigation` / `DashboardStatCard` / `AppointmentCard` / `AppointmentStatusBadge` / `PaymentStatusBadge` / `DoctorAvatar` / `SpecializationBadge` / `ConsultationFee` / `Card` / `Button` / `EmptyState` / `ErrorState` / `LoadingSkeleton` / `useAsyncResource` / `useAuth` / `LogoutButton`.

---

## 1. Route, guard and metadata

- **Canonical route:** `/patient/dashboard`. `ROUTES.patient.home` now points here (`ROLES.patient.homePath`), so login, "Back to dashboard" links and the dashboard navigation all target it. `ROUTES.patient.root = "/patient"` is kept for workspace detection (`RoleMeta.workspaceRoot`).
- **`/patient` redirect:** `next.config.ts` returns an HTTP `307` from `/patient` to `/patient/dashboard` (the previous page-level redirect pattern was removed because a prerendered page redirect returned `200` with a client-side redirect).
- **No route changes elsewhere:** `/operator/dashboard` → `/operator` and `/admin/dashboard` → `/admin` remain `307` aliases.
- **Patient-only access:** `(patient)/layout.tsx` wraps `DashboardLayout` in `RoleGuard allowedRoles={["patient"]}`, which composes `ProtectedRoute`:
  - guest → `AuthLoading` ("Redirecting to sign in…") → `router.replace("/login?next=%2Fpatient%2Fdashboard")`; the protected tree never renders;
  - operator / admin → `AuthLoading` ("Checking your access…") → `/unauthorized` (verified via in-app client navigation; no `/appointments/me` call is made);
  - patient → dashboard renders only after the session user is validated.
- **Metadata:** title `Patient Dashboard · CareSync`, description "View your CareSync appointments, account summary, and quick actions in one place." The page is a static route (`○ /patient/dashboard`) because all data loads on the client after the auth guard passes.

## 2. Backend contracts integrated

| Purpose | Service | Endpoint | Notes |
| --- | --- | --- | --- |
| Patient's appointments | `listMyAppointments()` / `fetchAllMyAppointments()` (`appointment.service.ts`) | `GET /api/v1/appointments/me?page=<n>&limit=50` | Bearer token attached by the shared `apiRequest` client. Backend scopes to the authenticated patient (`patientId` from the verified token); the client never sends a patient id. `limit` is clamped to the backend maximum 50 |
| Doctor name / specialty / avatar / clinics | `getPublicDoctorById()` (existing) | `GET /api/v1/doctors/:id` | Verified public endpoint, `skipAuth: true` (no `Authorization` header). One request per unique valid `doctorId`, deduplicated with a `Set` |

Why the second call: `SafeAppointment` (`server/src/modules/appointment/appointment.service.ts`) returns only `doctorId` and `clinicId`, not doctor name or specialty. The dashboard resolves public doctor profiles for those ids and maps `clinicId` onto the doctor's `clinics[]` to get a clinic name when it exists. No `/users/me` request is made (the profile card reads `useAuth().user`), and no other endpoint is called.

Request behavior:

- **Full pagination sweep:** the first page is requested with `limit=50`; every subsequent page up to `meta.totalPages` is fetched before data is returned. `complete` is `true` only when every page succeeded, `meta.total` was identical on every page, and the deduplicated (by appointment `id`) record count equals `meta.total`. A single paginated response is never treated as the full set.
- **Doctor lookup failures are isolated:** a `404`/`5xx`/network failure for one doctor yields `null` for that id and the dashboard still renders with an honest fallback ("Doctor details unavailable"); aborted/canceled requests still cancel the whole load so stale results are discarded.
- **Session expiry:** a `401` from `/appointments/me` goes through the shared API client's session-expired flow (`AuthProvider` → `unauthenticated`, toast, redirect to `/login?next=%2Fpatient%2Fdashboard`, inline "Your session has expired. Please sign in again.").
- **Error sanitization:** error text shown in the UI comes from `useAsyncResource`'s visitor-friendly messages (server → "CareSync is having trouble loading this right now. Please try again in a moment."); raw backend messages/stack details are never rendered or logged.

## 3. Statistics calculation

`calculateAppointmentStats()` in `src/lib/patient-dashboard.ts` works only on the complete, verified sweep:

| Card | Source |
| --- | --- |
| Total Appointments | `meta.total` (only when `complete === true`) |
| Upcoming Appointments | count of `pending`, `confirmed`, `in_progress` — the backend's `APPOINTMENT_ACTIVE_STATUSES` |
| Completed Appointments | count of `completed` |
| Cancelled Appointments | count of `cancelled` |

- Statuses are used exactly as the backend defines them; no status is renamed or invented. Every appointment falls into exactly one bucket, so `total = upcoming + completed + cancelled`.
- **Indeterminate stats:** when the sweep is incomplete (page failure aborts the load; totals drifting between pages or a record-count mismatch at the end) all four cards show `—` with "Unavailable right now" on `DashboardStatCard`, instead of a partial or misleading number.
- The sweep runs as one `useAsyncResource` loader, so the statistics, Upcoming and Recent sections always reflect the same complete result. Retry re-runs the whole loader.

## 4. Dashboard sections

- **Welcome:** CareSync eyebrow ("CareSync patient dashboard"), `h1` "Welcome back, {user.name}" (name from `useAuth()`, never hardcoded), short description, and a **Book Appointment** button linking to `/doctors`. No booking mutation exists.
- **Appointment overview:** four responsive `DashboardStatCard`s with Lucide icons (primary / secondary / success / danger tones).
- **Quick actions:** Find a Doctor → `/doctors`; Book Appointment → `/doctors` (`BOOK_APPOINTMENT_NAV.authenticatedHref`); My Appointments → `/patient/appointments` (real link since Part 05C); My Profile renders as a disabled "Coming soon" card (`aria-disabled="true"`, no link) because `/patient/profile` does not exist yet.
- **Upcoming Appointments:** all active-status appointments (`pending`, `confirmed`, `in_progress`) sorted by appointment date/time ascending. Each `AppointmentCard` shows doctor name, specialty badge, appointment reference, date, time, consultation mode, clinic (when resolved), status badge, payment badge, reason for visit, consultation fee and a **View Details** link (Next.js `<Link>` to `/patient/appointments/<id>` since Part 05C).
  - Loading: two card skeletons with a polite live status.
  - Empty: exact copy **"You have no upcoming appointments."** with a **Find Doctors** button → `/doctors`.
  - Error: friendly message, no raw error text, **Try again** button calling `reload()`.
- **Recent Appointments:** the 5 most recent appointments across all statuses, sorted by appointment date → start time → `createdAt`, descending. Each row shows doctor avatar/initials, doctor name, specialty, date, time, status badge, payment badge (from the backend `paymentStatus` enum) and a **View Details** link to `/patient/appointments/<id>`. Empty: "No recent appointments yet."; loading skeleton; error + retry.
- **View Details:** since Part 05C, opens the dedicated appointment details page at `/patient/appointments/[id]` (reference id, doctor profile, status + payment badges, date, time, consultation mode, fee, clinic when resolved, reason for visit, symptoms, cancellation reason, and backend-confirmed cancellation for active statuses). The dashboard itself calls no mutation endpoint; details and cancellation are documented in [`patient-appointments.md`](patient-appointments.md). In Part 05A this was a read-only in-dashboard `AppointmentDetailsDialog`, which has been removed.
- **Patient profile summary:** full name, email, avatar/initials fallback (`DoctorAvatar` with `profileImage` when present), and phone number. The backend `User` model has no phone field, so the phone row shows "Not provided" with a short explanation; no medical information is displayed and no Edit Profile action is rendered because `/patient/profile` does not exist yet.

Date/time formatting reuses `formatDate` / `formatTimeRange` (`src/lib/format.ts`), which treat backend appointment dates as UTC (the backend stores them at UTC midnight) and render 24-hour `HH:MM` times as 12-hour ranges.

## 5. Layout and navigation

- **Desktop (≥ 1024px):** `DashboardSidebar` (CareSync logo, "Patient portal" label, navigation, Logout), sticky `DashboardHeader` (breadcrumbs from the workspace default, signed-in account summary, **Sign out**), main content inside `ResponsiveContainer size="wide"`. Upcoming cards use a two-column grid at `md+`; the profile summary sits in a right-hand column at `xl+` (`22rem`) and stacks below on smaller screens.
- **Mobile/tablet (< 1024px):** the sidebar is hidden; `MobileDashboardNavigation` opens a left Sheet from the header menu button with the same items. Everything stacks to a single column; the page has no horizontal overflow at 390px.
- **Sidebar items** (`DASHBOARD_NAVIGATION.patient`): Dashboard (`/patient/dashboard`, `exact`, active with `aria-current="page"`), Find Doctors (`/doctors`), My Appointments (`/patient/appointments`, a real link since Part 05C, also active on `/patient/appointments/[id]`), My Profile, Payments. The last two carry `comingSoon: true` and render as non-link `div`s with `aria-disabled="true"`, `title="Coming soon"` and a "Soon" pill in both the desktop sidebar and mobile sheet — never broken links. A Logout control (`LogoutButton` → `useSignOut`) is rendered for the patient role in the sidebar and mobile sheet; the header also keeps its Sign out control.
- **Cross-role navigation safety:** `getWorkspaceRoleForPath` now matches against `RoleMeta.workspaceRoot` (`/patient`, `/operator`, `/admin`), so `/patient/dashboard` and other `/patient/...` paths are still recognized as the patient workspace for safe `next` validation and post-login redirects. Login with a cross-role `next` (e.g. an operator with `next=/patient/dashboard`) falls back to the user's own workspace.

## 6. States summary

| State | Behavior |
| --- | --- |
| Auth verification | `AuthLoading` from `ProtectedRoute` / `RoleGuard`; protected content is never rendered before the role check passes |
| Data loading | `DashboardSkeleton` (stats, quick actions, cards, list, profile) with `role="status"` and an sr-only label |
| Empty appointments | Stats `0`, Upcoming exact empty copy + Find Doctors, Recent empty state, zero doctor lookups |
| Request error | Stats `—` / "Unavailable right now"; both appointment sections show friendly error cards with Try again; no raw backend text; doctor lookups skipped |
| Retry | Re-runs the single loader, shows the skeleton, then renders all sections again |
| Indeterminate totals | Stats show `—` / "Unavailable right now"; fetched real records are still listed; no guessed totals |
| Doctor lookup failure | Affected cards/rows show "Doctor details unavailable"; other doctors render normally; the details page shows the same fallback in its doctor aside (Part 05C) |
| Session expiry (401) | Session cleared, redirect to `/login?next=%2Fpatient%2Fdashboard` with inline expired-session feedback |
| Logout | `POST /auth/logout` (best-effort), in-memory session cleared, plain `/login` (no `next`), dashboard URLs blocked afterwards |

## 7. Security and privacy

- All appointment data comes from the authenticated `GET /appointments/me`; no patient id is sent from the client and no records are hardcoded or shared across users.
- Doctor lookups use the public endpoint without a token; no token is ever logged or rendered.
- The profile card reads only the safe `User` from `useAuth()` (`name`, `email`, `profileImage`, `role`), and the dashboard does not fetch or display sensitive medical records (symptoms appear only on the patient's own appointment details page at `/patient/appointments/[id]` because they are part of the patient's appointment record; see [`patient-appointments.md`](patient-appointments.md)).
- Client guards are UX only; the backend `authenticate` + `authorize("patient")` middleware remains the enforcement boundary (`GET /appointments/me` returns `403` for other roles and `401` without a valid patient token).

## 8. Verification

> **Part 05C note:** the verification below is the historical Part 05A record for the dashboard at that stage. Where it mentions the read-only View Details dialog, "2 coming soon" quick actions, three "Soon" sidebar items, or dialog-based doctor-fallback copy, those items were superseded by Part 05C (View Details now links to `/patient/appointments/<id>`; My Appointments is a real link; only My Profile and Payments remain "Soon"; the dialog was removed). Current appointments behavior and its own verification are documented in [`patient-appointments.md`](patient-appointments.md).

Static checks on the final code: `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass. Build output includes `○ /patient/dashboard` (static) and no `/patient` page (handled by the `307` redirect).

Browser checks (headless Chrome via CDP against the production build, using a temporary contract-accurate mock API outside the repository because no seeded Atlas database was available in this environment) — 137 checks passed:

- **Guest:** `/patient/dashboard` → `/login?next=%2Fpatient%2Fdashboard`; guard loading state observed; dashboard content never appears; `/patient` → `307` → `/patient/dashboard` → login; no appointment requests.
- **Populated (6 appointments, 3 doctors):** login returns to the requested dashboard; title/meta; single `h1` "Welcome back, Test Patient"; stats `6 / 3 / 2 / 1`; 3 upcoming cards in ascending order with doctor/specialty/date/time/status/fee/clinic/reason; 5 recent rows in descending order with status + payment badges (6th record excluded); profile summary and honest phone fallback; 4 quick actions (2 links, 2 coming soon); sidebar active/disabled states and Logout; no broken `/patient/appointments`, `/patient/profile`, `/patient/payments` links; no horizontal overflow at 1280px.
- **Network contract:** exactly `GET /appointments/me?page=1&limit=50` with the patient bearer token, one unauthenticated `GET /doctors/:id` per unique doctor (3), no other endpoints (login aside), no mutation requests.
- **View Details dialog (Part 05A; superseded by Part 05C):** opened from upcoming and recent cards with real appointment + doctor data (including cancelled/refunded reason), read-only controls only, closed cleanly. Since Part 05C, View Details is a Next.js link to the dedicated `/patient/appointments/[id]` page.
- **Mobile (390px):** single-column stats/upcoming, no horizontal overflow; sheet opens with active Dashboard, disabled Soon items and Logout; Find Doctors navigates to `/doctors` and the sheet closes; patient stays signed in across client-side navigation.
- **Logout:** sidebar Logout posts `/auth/logout` with the token, lands on plain `/login`; revisiting `/patient/dashboard` redirects to login again.
- **Empty:** stats `0 / 0 / 0 / 0`, exact "You have no upcoming appointments." + Find Doctors link, empty recent state, zero doctor lookups.
- **Error + retry:** failed first request shows unavailable stats, both friendly error cards with Try again, no raw backend error/token in the DOM; retry recovers all sections with exactly two `/appointments/me` calls and three doctor lookups.
- **Pagination (62 records):** pages `page=1&limit=50` and `page=2&limit=50` both fetched and authenticated; stats `62 / 34 / 15 / 13`; 34 upcoming cards; 5 newest recent rows verified; only 3 unique doctor lookups.
- **Indeterminate totals:** with `meta.total` drifting on page 2, all stats show `—` / "Unavailable right now" while real records still list.
- **Doctor lookup failure (`500` on one doctor):** dashboard still loads with `6 / 3 / 2 / 1`; failed doctor shows "Doctor details unavailable" in cards/recent and (in the Part 05A dialog) an explanatory line; no raw error text; one lookup per unique doctor. Since Part 05C the details page keeps the same fallback in its doctor aside.
- **Session expiry:** `401` on `/appointments/me` redirects to `/login?next=%2Fpatient%2Fdashboard` and shows the friendly "Your session has expired" alert; dashboard content is gone.
- **Role protection:** operator and admin sign-ins land in their own workspaces and are sent to `/unauthorized` when client-navigating to `/patient/dashboard` without any patient API call; a patient's cross-role `next=/operator` is dropped and `/operator` redirects to `/unauthorized`; unauthorized copy names the signed-in role.
- **Runtime health:** zero uncaught exceptions and zero console errors; no console message contains a token or raw backend error.

Not verified in this environment:

- No live backend/Atlas end-to-end run (the real server was not started; verification used the contract-accurate mock described above).
- No automated unit/component test suite exists in the repository, so no `npm test` run was performed.
- No manual screen-reader or cross-browser (Firefox/Safari) pass.

## 9. Remaining dependencies

- **My Appointments pages** — implemented in Part 05C at `/patient/appointments` (active-status Upcoming + filterable, paginated Appointment history) and `/patient/appointments/[id]` (details and backend-confirmed cancellation); see [`patient-appointments.md`](patient-appointments.md). These replaced the read-only dialog and the "Soon" sidebar item. Remaining dependencies below are unchanged.
- **My Profile page** (`/patient/profile`) — profile editing and a phone-number field; the backend `User` model currently has no `phone` field, so the profile card honestly shows "Not provided" until that contract exists.
- **Payments page** (`/patient/payments`) — needs the payment history UI (the SSLCommerz backend module exists; no patient-facing payment page does).
- **Complete booking flow** — implemented separately in Part 05B at `/patient/book-appointment/[doctorId]` (see [`docs/appointment-booking.md`](appointment-booking.md)); the dashboard's own Book Appointment / Find Doctors CTAs still go to `/doctors`, and appointments created there appear in the dashboard's Upcoming/Recent sections after the next load. No booking mutation is called from the dashboard itself.
