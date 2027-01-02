# CareSync Patient Appointments (`/patient/appointments` and `/patient/appointments/[id]`)

Part 05C — the patient-only "My Appointments" listing and appointment details page, including backend-confirmed cancellation and the dashboard/booking navigation updates. Both routes live under the existing `(patient)` route group, so they inherit `RoleGuard allowedRoles={["patient"]}` and `DashboardLayout role="patient"`. No backend change was made for this stage; every value shown or submitted comes from verified CareSync endpoints or the authenticated session.

| Piece | File | Why |
| --- | --- | --- |
| Listing route | `src/app/(patient)/patient/appointments/page.tsx` | Static metadata (`My Appointments`, `noindex`), `Suspense` boundary with `MyAppointmentsPageSkeleton`, client `MyAppointments` island |
| Details route | `src/app/(patient)/patient/appointments/[id]/page.tsx` | Static metadata (`Appointment Details`, `noindex`), `Suspense` boundary with `AppointmentDetailsSkeleton`, async child awaiting the Next.js 16 `params` Promise |
| Listing orchestrator | `src/components/patient-appointments/my-appointments.tsx` | Reads `?status=&page=` from the URL, owns the per-page doctor resolver, runs the independent Upcoming and History resources, renders the header + sections |
| Listing sections | `upcoming-appointments-section.tsx`, `appointment-history-section.tsx`, `appointment-history-row.tsx`, `appointment-pagination.tsx` | Upcoming cards, filter chips, history rows, pagination, empty/out-of-range/error states |
| Details orchestrator | `src/components/patient-appointments/appointment-details.tsx` | Client-side id precheck, detail loading, success/warning notices, retryable error, cancellation dialog state and confirmed-cancel handling |
| Details view | `appointment-details-view.tsx`, `appointment-unavailable-state.tsx`, `appointment-details-skeleton.tsx` | Appointment/doctor/visit-notes presentation, invalid/not-found/forbidden states, route skeleton |
| Cancellation dialog | `src/components/patient-appointments/cancel-appointment-dialog.tsx` | Native `AlertDialog` confirmation with optional reason, trimmed limit, duplicate-submit lock, inline validation/rate-limit errors |
| Listing skeleton + barrel | `my-appointments-skeleton.tsx`, `index.ts` | Route-level loading skeleton and component exports |
| Pure helpers | `src/lib/patient-appointments.ts` | Query parsing/building, status filter options, pagination items, out-of-range detection, cancellable statuses, payload builder, cancellation validation and error classifier |
| Listing/detail services | `src/services/patient-appointments.service.ts` | `createPublicDoctorResolver`, `loadUpcomingAppointments`, `loadAppointmentHistory`, `loadAppointmentDetail` |
| Appointment API additions | `src/services/appointment.service.ts`, `src/types/appointment.ts` | `getAppointmentById`, `cancelAppointment` (with response validation), request/response types |

Reused design-system pieces: `AppointmentCard`, `AppointmentStatusBadge`, `PaymentStatusBadge`, `ConsultationFee`, `DoctorAvatar`, `SpecializationBadge`, `AlertDialog`, `Alert`, `Card`, `Button`, `Textarea`, `Label`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `LoadingSpinner`, `useAsyncResource`, `formatDate` / `formatWeekday` / `formatTimeRange`, `ROUTES`, `TYPOGRAPHY`.

---

## 1. Routes, guards and metadata

- **Canonical routes:** `/patient/appointments` (listing) and `/patient/appointments/[id]` (details). `ROUTES.patient.appointments = "/patient/appointments"` and `ROUTES.patient.appointmentDetails(id) = "/patient/appointments/<encoded id>"` were added in `src/constants/routes.ts`.
- **Patient-only access:** `(patient)/layout.tsx` wraps both pages in `RoleGuard allowedRoles={["patient"]}` + `DashboardLayout role="patient"`.
  - Guest → `ProtectedRoute` replaces to `/login?next=<encoded path + search>`; the protected page tree never renders. The login page returns a patient to the same listing (including `?status=&page=`) or details URL through the existing safe-return-path handling.
  - Operator / admin → `RoleGuard` sends the user to `/unauthorized`; a non-patient login with a patient `next` lands in its own workspace. Client guards are UX only — the backend `authenticate` + `authorize` middleware remains the enforcement boundary.
- **Listing rendering:** `AppointmentHistorySection` is a client component inside `MyAppointments`, which reads search params with `useSearchParams()`; the route page provides the required `Suspense` boundary with `MyAppointmentsPageSkeleton` as the static fallback. `next build` emits `/patient/appointments` as a static route (`○`).
- **Details rendering:** Next.js 16 `params` is a `Promise<{ id: string }>`; the route page awaits it inside an async child below `Suspense` (fallback `AppointmentDetailsSkeleton`). `next build` emits `/patient/appointments/[id]` as a Partial Prerender (`◐`).
- **Metadata:** both pages set static `title`/`description` and `robots: { index: false, follow: false }` — `My Appointments` and `Appointment Details`.

## 2. Backend contracts integrated

All requests go through the shared Axios client (`src/lib/api/client.ts`): base URL, 15s timeout, envelope guards, in-memory bearer-token attachment, no retries, no console logging.

| Purpose | Service | Endpoint | Notes |
| --- | --- | --- | --- |
| Patient's appointments (listing, upcoming sweep, history) | `listMyAppointments()` / `loadUpcomingAppointments()` / `loadAppointmentHistory()` | `GET /api/v1/appointments/me` | `authenticate` + `authorize("patient")`. Query: `page` (1+), `limit` (backend default 20, max 50), single `status` (`pending \| confirmed \| in_progress \| completed \| cancelled`), optional `date` (`YYYY-MM-DD`, UTC midnight). Response `data.appointments: SafeAppointment[]` + `meta { page, limit, total, totalPages }` (`totalPages: 0` when empty), ascending by `appointmentDate, startTime, _id`. The client never sends a patient id; the backend scopes by the bearer token |
| One appointment (details) | `getAppointmentById()` | `GET /api/v1/appointments/:id` | `authenticate` + `authorize("patient","operator","admin")`. Invalid id → `400 INVALID_OBJECT_ID`; missing → `404 APPOINTMENT_NOT_FOUND`; another patient's record → `403`; success → `200 data.appointment`. The service also rejects a 2xx body whose appointment id does not match the requested id (`INVALID_APPOINTMENT_RESPONSE`) |
| Cancel appointment | `cancelAppointment()` | `PATCH /api/v1/appointments/:id/cancel` | `authenticate` + `authorize(...)`. Body is optional `{ cancellationReason?: string \| null }` (trimmed, max 1000; other keys → `FIELD_NOT_ALLOWED`; blank/absent → `null`). Only the owning patient's record can be cancelled (`403` otherwise; `404` when missing). `completed` / `cancelled` → `409 INVALID_STATUS_TRANSITION`; active statuses are cancellable. Success `200 data.appointment` (`status: "cancelled"`, `cancellationReason`, `cancelledBy`, `updatedAt`); the backend releases the slot and notifies the doctor. The service resolves only when HTTP 200 returns an appointment with the same id and `status === "cancelled"`; any other 2xx throws `INVALID_CANCELLATION_RESPONSE` |
| Doctor name / specialty / avatar / clinics | `createPublicDoctorResolver()` → `getPublicDoctorById()` | `GET /api/v1/doctors/:id` | Public, `skipAuth: true` (no token attached). The appointment payload only carries `doctorId`/`clinicId`/`slotId`; the client resolves public profiles separately |

Why a doctor endpoint: `SafeAppointment` does not embed doctor name or specialty. The listing and details page resolve `GET /api/v1/doctors/:id` through a page-session `createPublicDoctorResolver()` that:
- validates the id (24 hex characters) before calling the API and returns `null` for malformed ids;
- deduplicates concurrent in-flight requests and shares one cache between the Upcoming and History loaders on the listing page;
- caches **successes only** — failures resolve to `null` and are **not** cached, so a retry can re-attempt them;
- never fails the appointment load: one unavailable doctor renders the honest fallback "Doctor details unavailable" while the rest of the appointment data stays visible.

Request behavior:
- No request retries, no token/response logging, no request body fields beyond the documented allow-lists.
- `401` responses go through the shared session-expiry flow (token cleared, `AuthProvider` moves to unauthenticated, redirect to `/login?next=<current path + search>` with inline expiry feedback).
- Error text shown for failed loads comes from `useAsyncResource`'s visitor-friendly messages; raw backend messages/stacks are never rendered.

## 3. Listing page (`/patient/appointments`)

### 3.1 Layout and content

- **Header card:** eyebrow "Patient workspace", `h1` "My Appointments", description, and a **Find Doctors** button → `/doctors`.
- **Upcoming appointments:** `UpcomingAppointmentsSection` — heading "Upcoming appointments", description "Active appointments that are pending, confirmed, or in progress, soonest first." Each `AppointmentCard` shows the real doctor name/specialty, date, time, consultation mode, clinic (when resolved), appointment reference, status badge, payment badge, reason for visit, consultation fee and a **View Details** link to `/patient/appointments/<id>`.
- **Appointment history:** `AppointmentHistorySection` — heading "Appointment history", description "Every appointment on your account, soonest first. Filter by status or browse page by page." Plus status filter chips, a range summary ("Showing X–Y of N appointments [· Filtered by <label>]"), the paginated list and pagination.

### 3.2 URL-driven filter and pagination state

State lives in the URL as `?status=<status>&page=<n>` and is parsed with `parsePatientAppointmentsQuery`:

- `status` accepts only the five backend statuses (`pending`, `confirmed`, `in_progress`, `completed`, `cancelled`); any other value becomes `null` ("All statuses").
- `page` accepts a positive safe integer; missing, `0`, negative, non-numeric or unsafe values become `1`.
- `buildPatientAppointmentsHref({ status, page })` omits defaults (`page=1`, no status filter), so links stay canonical.
- All filter and pagination controls are Next.js `<Link scroll={false}>` elements — never plain anchors or `router.push` — because the auth token lives in memory only; a full page reload would drop the session. Changing the status filter always resets to page 1.
- Sanitized params only are sent to the backend; invalid URL input never reaches the API.

### 3.3 Upcoming appointments (active-status sweep)

"Upcoming" means every appointment whose backend status is active (`pending`, `confirmed`, `in_progress`), independent of the history `status` filter and page.

- `loadUpcomingAppointments(signal, resolver)` requests every active status separately with `limit=50`, because ascending server order means page 1 of an unfiltered query may only contain older visits. Each status is swept up to `meta.totalPages`, capped at 20 pages (1,000 active appointments per status) for safety.
- Results are merged and deduplicated by appointment `id`, enriched with resolved doctor profiles, and sorted soonest first (appointment date → start time → `createdAt` → id).
- The upcoming resource is independent of the history resource, so one failing does not hide the other; each section has its own **Try again**.

### 3.4 Appointment history (filter + pagination)

- `loadAppointmentHistory({ page, limit: 8, status }, signal, resolver)` requests one page from `GET /api/v1/appointments/me` in the backend's ascending order, with the single optional `status`. `page` size is `APPOINTMENT_HISTORY_PAGE_SIZE = 8` (clamped to 1–50).
- `meta.total` and `meta.totalPages` come from the backend (with a safe fallback only if meta is missing).
- History rows (`AppointmentHistoryRow`) show doctor avatar/initials, doctor name (or "Doctor details unavailable"), specialization (when resolved), appointment date/time, status badge, payment badge (when the status is recognized), appointment reference and a **View Details** link.
- **Filter chips:** "All statuses" plus the five status labels from `APPOINTMENT_STATUS_META` — Pending, Confirmed, In progress, Completed, Cancelled. The active chip uses `aria-current="page"`; the group is a labelled `<nav aria-label="Filter appointment history by status">`.
- **Pagination:** rendered only when `totalPages > 1`. Uses `buildAppointmentPaginationItems` (all pages when ≤ 7; a first/last + window with ellipses for larger totals), Previous/Next links at the bounds (disabled buttons otherwise), `rel="prev"/"next"`, `aria-current="page"` on the active page, and preserves the active status in every link.

### 3.5 States

| State | Where | Behavior |
| --- | --- | --- |
| Route/initial loading | Route `Suspense` fallback / until params resolve | `MyAppointmentsPageSkeleton` with `role="status"`, `aria-live="polite"`, `aria-busy="true"`, sr-only "Loading your appointments…" |
| Upcoming loading | Upcoming section | Two card skeletons in a polite status region ("Loading upcoming appointments…") |
| History loading | History section | Five list-row skeletons in a polite status region ("Loading appointment history…") |
| Upcoming API error | Upcoming section | "We couldn't load your upcoming appointments" + friendly message + **Try again**; history stays usable |
| History API error | History section | "We couldn't load your appointment history" + friendly message + **Try again**; upcoming stays usable |
| Unfiltered empty account | Both sections | Upcoming: "You have no upcoming appointments." + **Find Doctors** → `/doctors`; History: "No appointments yet" + **Find Doctors** |
| Filtered empty | History section | "No matching results" with the active status label + **Clear status filter** → `/patient/appointments` |
| Out-of-range page | History section | "This page has no appointments" explaining the requested page vs. the real total, with **Go to page N** linking to the clamped last page (never pretends the account is empty) |
| Session expiry (`401`) | Shared API client / `AuthProvider` | Token cleared, redirect to `/login?next=<listing path + query>` with inline expiry message; signing in as a patient returns to the same filtered page |

## 4. Details page (`/patient/appointments/[id]`)

### 4.1 Id validation and loading

- `AppointmentDetails` checks `isValidAppointmentId(appointmentId)` (exactly 24 hex characters) before mounting the loader. A malformed id never reaches the API and renders `AppointmentUnavailableState reason="invalid"`.
- Valid ids are canonicalized to lowercase and passed to `ValidAppointmentDetails`, keyed by `appointmentId` so navigating between two details pages remounts state and re-fetches.
- `loadAppointmentDetail(id, signal, resolver)` returns an explicit result:
  - `200` → `{ state: "loaded", appointment, doctor, clinicName }` after resolving the public doctor profile;
  - `400 INVALID_OBJECT_ID` (body code or detail code) → `{ state: "invalid" }`;
  - `404` → `{ state: "not-found" }`;
  - `403` → `{ state: "forbidden" }`;
  - network/timeout/`5xx`/`401`/other failures are thrown so the page shows a retryable error (and `401` triggers the shared session-expiry redirect).
- Loading shows `AppointmentDetailsSkeleton` (polite status, sr-only "Loading appointment details…"). A retryable failure shows "We couldn't load this appointment" with **Try again** and **Back to My Appointments**.

### 4.2 Unavailable states

`AppointmentUnavailableState` renders a dedicated page-level state (with **My Appointments** and **Find Doctors** links) and never leaks appointment or doctor data:

| Reason | Heading | Copy intent |
| --- | --- | --- |
| `invalid` | "This appointment link isn't valid" | The address doesn't include a valid appointment ID |
| `not-found` (`404`) | "Appointment not found" | Not found on the patient's account (may have been removed or the link is wrong) |
| `forbidden` (`403`) | "You don't have access to this appointment" | Only the patient who booked an appointment can view its details; no existence details disclosed |

### 4.3 Loaded content

`AppointmentDetailsView` renders only backend values:

- **Header:** **Back to My Appointments** link, eyebrow "Patient workspace", `h1` "Appointment details", real status badge + payment status badge, and "Appointment reference `#<id>`".
- **Cancellation area:**
  - `pending`, `confirmed`, `in_progress` → **Cancel Appointment** button (opens the confirmation dialog) with the caption "Cancelling releases your slot for other patients and can't be undone."
  - `completed` → caption "Completed appointments can no longer be cancelled." (no button).
  - `cancelled` → caption "This appointment has already been cancelled." (no button).
  - The button is rendered from the backend `status` only (`canCancelAppointment`); the dialog itself is mounted only while open and only when an appointment is loaded, so every reopening starts with a fresh empty form.
- **Appointment information card:** date (`formatWeekday`, e.g. "Fri, Feb 12, 2027"), time range (`formatTimeRange`, e.g. "9:00 AM – 9:30 AM"; backend stores UTC-midnight `appointmentDate` and `HH:mm` `startTime`/`endTime`), consultation mode ("Online consultation" / "In-person visit"), appointment status, consultation fee (`ConsultationFee`, e.g. "BDT 800"), payment status, and clinic name when it resolves from the doctor's public clinics.
- **Visit details card:** reason for visit, symptoms, and cancellation reason when present (trimmed, `whitespace-pre-line`, `break-words`); otherwise "No additional visit notes were recorded for this appointment." Empty fields are omitted rather than shown blank.
- **Doctor information aside:** public doctor profile — avatar, name, specialization badge, professional title, experience ("N years" / "Not listed"), current consultation fee, and **View doctor profile** → `/doctors/<id>`. When the public profile cannot be resolved, the aside shows "Doctor details unavailable" while the appointment information remains visible.
- **Notices:** success (`role="status"`, "Appointment cancelled" / "CareSync confirmed your cancellation. Your slot has been released, and the appointment below shows its latest status.") and warning (`role="alert"`, title/message from `classifyCancellationError`) alerts appear above the content.
- **Hidden-route cleanup:** Next.js keeps previously visited route segments mounted but hidden and unmounts their effects while hidden. A cleanup effect clears notices and dialog state, so returning to a details page from elsewhere starts clean and re-fetches the latest appointment (for example, a previously cancelled appointment cannot show a stale success notice when another appointment is opened).

## 5. Cancellation flow

### 5.1 Confirmation dialog

`CancelAppointmentDialog` is a Base UI `AlertDialog` (native `role="alertdialog"`), mounted only while open:

- **Copy:** title "Cancel this appointment?", description with the real doctor name (or "your doctor"), weekday date and time range, explaining that the slot is released and cancellation can't be undone.
- **Optional reason:** labelled textarea "Reason for cancellation (optional)" with helper text "Only this reason is sent with your cancellation request." and a live trimmed counter "N / 1000 characters" (matching the backend limit).
- **Client validation:** `getCancellationReasonError` rejects a trimmed reason over 1000 characters; the counter turns destructive, an inline `role="alert"` error appears, and the confirm button is `aria-disabled` so no PATCH can be sent. Editing the reason clears server/field errors.
- **Buttons:** **Keep Appointment** (outline) and **Yes, cancel appointment** (destructive). While submitting, the confirm button shows a spinner + "Cancelling appointment…", `aria-busy="true"`, and both buttons stay focusable with `aria-disabled` (native `disabled` would drop focus to `<body>` and let Tab escape the modal).
- **Dialog dismissal semantics:** `AlertDialog` keeps native alert-dialog behavior — focus moves into the dialog and is trapped across textarea and both buttons; **Escape** and **Keep Appointment** close it without a PATCH and restore focus to the trigger; **backdrop/outside clicks do not dismiss** it (Base UI forces `disablePointerDismissal` for alert dialogs), so the patient must choose explicitly.
- **In-flight lock:** `submitLockRef` + `isSubmitting` reject duplicate confirm activations, allow only one PATCH per attempt, ignore Keep/Escape attempts, make the textarea `readOnly`, and keep the dialog open until the request settles.

### 5.2 Request payload

`buildCancelAppointmentPayload(reason)` sends only:

```json
{ "cancellationReason": "Need to reschedule" }
```

or `{}` when the trimmed reason is empty (the backend stores `null`). `cancelAppointment` re-trims and allow-lists the body itself. A status, patient id, or any other field is never sent.

### 5.3 Success and error handling

- **Success is shown only after backend confirmation:** `cancelAppointment` resolves only for an HTTP 200 whose `data.appointment` has the same id and `status === "cancelled"`. The dialog closes, the success notice appears, and the details page reloads from `GET /api/v1/appointments/:id`; the rendered state (badges, cancel button, visit notes) always reflects the refreshed backend record.
- **No optimistic UI:** nothing is marked cancelled, no success notice is shown, and no reload happens while the request is pending or after a rejection.

`classifyCancellationError` maps every failure to safe copy and an action:

| Backend condition | Dialog | Page notice | Refresh | Behavior / copy |
| --- | --- | --- | --- | --- |
| `400` / `422` validation (e.g. reason too long) | Stays open | — | No | Inline field error (backend `cancellationReason` message; `INVALID_TEXT` maps to the max-length message) + destructive form alert "Your appointment was not cancelled. Check the highlighted field and try again." Input preserved; editing clears errors |
| `429` rate limited | Stays open | — | No | Inline alert "Too many cancellation attempts. Please wait a moment and try again." Actions re-enable after settling |
| `409` conflict (`INVALID_STATUS_TRANSITION` or concurrent change) | Closes | Warning `role="alert"` "This appointment can't be cancelled" — status changed before confirmation (may be completed or cancelled); refreshed to show latest status | Yes | Real state is refetched; if it became `completed`, the page shows Completed with no Cancel button |
| `404` or `400 INVALID_OBJECT_ID` | Closes | Warning "Appointment not found" — no longer exists on the account; refreshed | Yes | Never shown as success |
| `403` | Closes | Warning "You can't cancel this appointment" — only the owning patient can cancel | Yes | No success |
| Network / timeout | Closes | Warning "Cancellation not confirmed" — couldn't confirm whether the cancellation reached CareSync; check connection, appointment refreshed to latest status | Yes | Never claims success or failure |
| `5xx` / malformed 2xx (`INVALID_CANCELLATION_RESPONSE`) | Closes | Warning "Cancellation not confirmed" — CareSync couldn't confirm; refreshed to latest status; try again if still active | Yes | A 2xx that isn't a matching `cancelled` appointment is treated as a failure |
| Unknown / non-`ApiError` | Closes | Warning "Cancellation not confirmed" — something went wrong before confirmation; refreshed | Yes | Safe generic copy |
| `401` session expired | Closes | None locally | No | The shared API client clears the token and emits session expiry; `AuthProvider` redirects to `/login?next=<details path>` with inline expiry feedback. Signing in again returns to the active appointment. Local warning/success notices never compete with the redirect |

- Every closing failure path sends exactly one PATCH and re-fetches the appointment; none shows the success notice or marks the appointment cancelled locally.
- Cancelling from the listing is not offered — cancellation exists only on the details page.

## 6. Integration changes

- **Patient navigation (`src/constants/navigation.ts`):** "My Appointments" is now a real link (`ROUTES.patient.appointments`). Only "My Profile" and "Payments" remain `comingSoon: true`; `/patient/appointments/<id>` highlights "My Appointments" through the existing nested-route active matching.
- **Dashboard quick actions (`components/patient-dashboard/quick-actions.tsx`):** "My Appointments" is a real link to `/patient/appointments`; only "My Profile" remains "Coming soon".
- **Dashboard Upcoming/Recent (`components/patient-dashboard/upcoming-appointments.tsx`, `recent-appointments.tsx`, `patient-dashboard.tsx`):** View Details is now a Next.js `<Link>` to `/patient/appointments/<id>` (session survives navigation). The old in-dashboard read-only dialog, its `onViewDetails` props/state and `appointment-details-dialog.tsx` (plus its barrel export) were removed; appointment details are only shown on the dedicated details page.
- **Booking confirmation (`components/booking/booking-confirmation.tsx`):** **View My Appointments** now links to `/patient/appointments` instead of `/patient/dashboard`.
- **Routes (`src/constants/routes.ts`):** added `ROUTES.patient.appointmentDetails(appointmentId)`.
- **No backend changes:** `server/` was not modified.

## 7. Security and privacy

- **Patient-only UI + backend enforcement:** both routes sit under `RoleGuard(["patient"])`; the backend still enforces authentication, role, and ownership on `GET /appointments/me`, `GET /appointments/:id`, and `PATCH /appointments/:id/cancel`. A `403` for another patient's record renders the generic no-access state without confirming details or leaking record data.
- **No client-supplied patient identity:** list, detail, and cancel requests never include a patient id — only the URL appointment id and an optional trimmed `cancellationReason`. The bearer token comes from the in-memory session store; it is never written to `localStorage`/`sessionStorage`/cookies, placed in URLs, or logged.
- **Public doctor lookups:** `GET /api/v1/doctors/:id` uses `skipAuth: true`; a public failure cannot expire the patient session and no token is attached.
- **Safe output:** only fixed copy and sanitized visitor messages are rendered; raw backend messages, stacks, tokens, and payloads are never shown or logged. Invalid ids are rejected locally before any request.
- **No optimistic state:** authentication/session errors and every cancellation failure keep the page truthful; success requires the backend-confirmed `cancelled` appointment.
- **Medical data hygiene:** visit notes (reason, symptoms, cancellation reason) appear only on the patient's own appointment details page; history/listing rows do not display them, and no data is persisted in browser storage. Notices/dialog state are cleared on hidden-route cleanup.
- **No payment mutation:** this stage never calls payment endpoints and never changes payment status; a cancelled/refunded appointment simply shows the backend's real payment badge.
- **Verification isolation:** all runtime verification used a temporary mock API and browser profile outside the repository; no credentials, fake appointments, or mock servers exist in the codebase.

## 8. Responsive behavior and accessibility

| Area | Mobile | Desktop |
| --- | --- | --- |
| Listing header | Stacked; full-width text; Find Doctors button below | Two-column header row (text left, CTA right) |
| Upcoming | Single column of cards | Two-column grid (`md:grid-cols-2`) |
| History rows | Stacked info + View Details button, wrapping metadata, long references break-all | Horizontal row with info left, View Details right |
| Filters/pagination | Chips wrap; pagination stacks with wrapping page links | Same controls on one row, space-between |
| Details | Single column; cards stack (info → visit details → doctor aside); Cancel button under the header | Two-column grid `minmax(0,1fr)` + 20–22rem doctor aside, Cancel button top-right |
| Dialog | Fits 390px viewport; long unbroken reasons wrap; still focus-trapped | Centered `sm:max-w-lg` modal |

Verified at 390×844: listing, details, and cancel dialog fit without horizontal overflow (`scrollWidth <= clientWidth`); long unbroken cancellation reasons wrap inside the dialog and Escape still dismisses without a request.

Accessibility:
- One `h1` per page (listing header "My Appointments"; details "Appointment details" or the unavailable-state heading; error state uses a visually hidden `h1`), sections labelled by their `h2` via `aria-labelledby`.
- Filter chips are links in a labelled `<nav>` with `aria-current="page"`; pagination is a labelled `<nav>` with `aria-current`, `rel`, and Previous/Next state; icons are decorative (`aria-hidden`).
- Skeletons expose `role="status"`, `aria-live="polite"`, `aria-busy="true"` and sr-only loading text; errors/empty states use the shared `ErrorState`/`EmptyState` patterns; notices use `role="status"` for success and `role="alert"` for warnings.
- The cancellation dialog is a native `AlertDialog`: initial focus moves into the dialog, Tab cycles through the textarea and both buttons, Escape/Keep dismiss and restore focus to the trigger, and the busy state keeps controls focusable with `aria-disabled`/`aria-busy`. Success can be confirmed by keyboard (Enter on the focused confirm button).
- Details "View Details" links include `aria-label="View details for appointment with <doctor>"`; the long appointment reference is selectable text.

## 9. Verification

### Static checks (run in `client/`)

- `npm run typecheck` (`next typegen && tsc --noEmit`) — clean.
- `npm run lint` (ESLint) — clean.
- `npm run build` — clean; route output includes `○ /patient/appointments` and `◐ /patient/appointments/[id]` (actual output recorded at the end of the stage).

### Runtime browser verification (44/44 checks passed)

Production build served with `npm run start -- -p 3100`, headless Chrome driven via CDP against a temporary contract-accurate mock API on `127.0.0.1:5001` implementing the verified endpoints (`/auth/login`, `GET /appointments/me` with `page`/`limit`/`status`, `GET /appointments/:id`, `PATCH /appointments/:id/cancel`, `GET /doctors/:id`) — no database touched; harness files and screenshots stayed outside the repository. The native keyboard/mouse checks were run with Playwright's **Chrome Headless Shell 161.0.8219.4** because the installed Chrome 159 headless build stopped delivering CDP keyboard/mouse input after patient login in this environment; the app itself was not modified for this.

The mock fixtures included active and historical appointments across all five statuses, an in-progress appointment whose public doctor profile was unavailable, a completed paid appointment, a cancelled/refunded appointment with a backend reason, and another patient's appointment id. Mock data was reset between suites and is not part of the repository.

**Listing suite — 16/16 PASS** (`test-01`):
- Guest opening `/patient/appointments` redirects to `/login?next=…`; no API calls and no stored secrets.
- Initial listing shows the route + section loading skeletons, then 4 upcoming cards and 8 history rows.
- API contract: authenticated `GET /appointments/me` only, no `patientId`, active-status sweeps + one 8-row history page.
- Upcoming cards show real doctor/specialty, date/time, status, payment status, fee and View Details links in ascending order.
- History rows show doctor/specialty or the honest fallback, date/time, status, payment status, reference, and View Details; labels match backend enums.
- "My Appointments" is an active real sidebar link; no token/JWT in `localStorage`, `sessionStorage`, or cookies.
- Dashboard Quick Actions / Upcoming / Recent navigate to the real listing/details via Next links; the session survives.
- Pagination page 2 is SPA navigation (memory session preserved) and shows the remaining 6 rows.
- All five backend status filters and "All statuses" call `GET /appointments/me` with the single status, reset to page 1, and show accurate counts/rows.
- Filtered-empty shows "No matching results" with a working "Clear status filter"; unfiltered data returns.
- Upcoming fetch failure shows the section error + Try again while history stays usable, and retry recovers; history fetch failure behaves the same with upcoming usable.
- True empty account shows "You have no upcoming appointments." and "No appointments yet" with Find Doctors links; data recovers after clearing the mock.
- Out-of-range `?page=9` shows an honest page-out-of-range state with "Go to page 2"; the valid page loads the remaining rows.
- Invalid `?status=bogus&page=0` falls back safely to all statuses, page 1; only sanitized params are sent to the backend.
- No uncaught errors or unexpected console warnings.

**Details suite — 13/13 PASS** (`test-02`):
- Pending appointment loads with skeleton, real reference/doctor/date/time/status/fee/payment/notes, and Cancel Appointment.
- Confirmed in-person appointment shows clinic, paid status, notes, and Cancel Appointment.
- In-progress appointment with an unavailable public doctor profile still renders all appointment details, the "Doctor details unavailable" fallback, and Cancel Appointment.
- Completed appointment shows Completed/Paid/date/time/fee/notes and no Cancel action, with its caption.
- Cancelled appointment shows the backend cancellation reason, refunded payment status, and no Cancel action.
- Guest details URL redirects to login with `next`; malformed id shows the dedicated invalid-link state without any API call.
- Missing appointment (`404`) shows the dedicated Appointment not found state with navigation links.
- Another patient's appointment (`403`) shows the dedicated no-access state and leaks no appointment/doctor data.
- Backend `400 INVALID_OBJECT_ID` maps to the invalid-link state and is not retried.
- Detail GET `500` shows the retryable error state (after skeleton); Try again reloads the appointment.
- Listing `401` uses the shared session-expiry flow: redirect to login with `next` (including query) and inline expiry message; re-login returns to the filtered page.
- Operator login with a patient `next` lands in `/operator` and never mounts or requests the patient appointments page.
- No uncaught errors or unexpected console warnings.

**Cancellation + responsive suite — 15/15 PASS** (`test-03`):
- Dialog shows real appointment copy, traps Tab focus, restores focus to the trigger, dismisses without PATCH via Escape and Keep Appointment, and ignores backdrop clicks like a native AlertDialog.
- Optional reason enforces the trimmed 1000-character limit locally, blocks confirm without a PATCH, and keeps valid input raw while counting trimmed characters.
- `400` validation rejection keeps the dialog open with the backend field error, form alert, preserved input, and exactly one PATCH; editing clears the errors.
- `429` keeps the dialog open with an inline alert, re-enables actions after settling, sends exactly one PATCH, and never refreshes or claims cancellation.
- Slow cancellation locks actions (duplicate clicks, Keep, Escape, backdrop ignored), shows no early success, sends one PATCH with the trimmed `{ cancellationReason }`, then refreshes to backend-confirmed Cancelled with the success notice.
- After confirmed cancellation, the appointment disappears from Upcoming and appears under the Cancelled filter with its real row data.
- Confirmed appointment cancelled with an empty reason sends exactly `{}` (no fabricated reason/status/patientId), refreshes to Cancelled, and leaves payment status untouched.
- Navigating from a cancelled appointment to another details page clears the old success notice and dialog state.
- In-progress appointment (with unavailable doctor profile) cancels via keyboard Enter, sends one trimmed PATCH, refreshes to Cancelled, and keeps the doctor fallback.
- Listing after three cancellations shows only the remaining active appointment under Upcoming, 6 rows under Cancelled (newest-selected and backend order preserved), and 1 under Pending.
- `409`, network failure, `500`, malformed 200, `403`, and `404` all close the dialog, show a warning notice (never success), send exactly one PATCH, and refetch the appointment back to its real active state.
- `401` during cancellation uses the shared session-expiry flow: login redirect with `next`, inline expiry message, no local warning/success, no stored token, and re-login returns to the active appointment.
- When cancellation loses a race (`409` after the status became Completed), the page never claims success, warns, refetches, and shows the real Completed state with no Cancel button.
- At 390×844 the listing, details, and cancel dialog fit without horizontal overflow; long unbroken reasons wrap and Escape still dismisses without a request.
- No uncaught errors, unexpected console warnings, or stored secrets.

### Not verified in this environment

- No live backend/MongoDB Atlas end-to-end run: the real API server was not started against a database; verification used the contract-accurate mock described above. Backend endpoint behaviour (`403`/`404`/`409`/`400`/`500`, ownership, slot release, doctor notification) was taken from the verified contracts/source, not exercised live.
- No repository test framework (no `npm test` in `client/`), so no unit/component/E2E suite was added or run.
- Operator/admin appointment management UIs are out of scope for this stage; payment processing, refunds, and payment status mutation are not implemented and were not tested.
- No manual screen-reader pass (VoiceOver/NVDA) and no cross-browser run (Firefox/Safari); responsive checks were done in headless Chromium at 390×844 (mobile) and 1280×900 (desktop) viewports, not on physical devices.
- Other cancellation error shapes (for example unusual `422` detail variants or expired-token responses without a redirect) are covered by the same classifier branches but not individually exercised beyond the cases listed above.

## 10. Remaining dependencies

- **My Profile page** (`/patient/profile`) — profile editing and a phone-number field; the backend `User` model has no phone field yet, so the patient profile card and booking form keep their honest fallbacks. The sidebar/quick action remains "Coming soon".
- **Payments page** (`/patient/payments`) — needs the patient payment history/initiation UI and gateway flow; this stage does not process payments or change payment status. The sidebar item remains "Coming soon".
- **Operator/admin appointment management** — operator/admin appointment routes and actions are separate future modules; the backend already authorizes those roles on the appointment endpoints.
- **Refund handling after cancellation** — cancelling an appointment does not itself issue a refund or payment-status change; the page displays the backend's real `paymentStatus` (for example, `refunded` only when the backend reports it).
- **Active-appointment sweep cap** — Upcoming sweeps each active status up to 20 pages × 50 (1,000 appointments per status); records beyond that cap would not be listed in Upcoming. The backend also supports a `date` filter, which the listing UI does not expose (free-text date filtering is not part of the requested scope).
- **Session persistence / refresh** — the access token remains memory-only; after a reload or `401` the patient signs in again and returns via `next`. HttpOnly cookies + refresh tokens remain backend dependencies.
- **Doctor directory fallback** — unresolved public doctor profiles (deleted/inactive doctor, public API failure) display "Doctor details unavailable"; there is no separate backend field on appointments to embed the doctor's name/specialty at booking time.
