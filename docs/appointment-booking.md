# CareSync Appointment Booking (`/patient/book-appointment/[doctorId]`)

Part 05B — the patient appointment booking flow. The route lives at `src/app/(patient)/patient/book-appointment/[doctorId]/page.tsx` inside the existing `(patient)` route group, so it inherits `RoleGuard allowedRoles={["patient"]}` and `DashboardLayout role="patient"`. No backend change was made for this stage; every value shown and submitted comes from verified CareSync endpoints or the authenticated session.

| Piece | File | Why |
| --- | --- | --- |
| Route page | `src/app/(patient)/patient/book-appointment/[doctorId]/page.tsx` | Static metadata (`Book Appointment` → `Book Appointment · CareSync`, `robots: noindex`), `Suspense` boundary with `BookingSkeleton`, async child awaiting `params: Promise<{ doctorId }>` |
| Booking orchestrator | `src/components/booking/appointment-booking.tsx` | Validates the doctor id, loads the doctor, owns availability/slots resources, selection state, the React Hook Form form, submission and error/session handling, layout |
| Required components | `doctor-booking-summary.tsx`, `appointment-date-picker.tsx`, `time-slot-selector.tsx`, `patient-information-form.tsx`, `booking-summary.tsx`, `booking-confirmation.tsx`, `booking-skeleton.tsx` | Doctor card, UTC calendar, slot grid, patient form, review/confirm card, success screen, loading skeleton |
| Barrel | `src/components/booking/index.ts` | Exports the booking components |
| Pure helpers | `src/lib/booking.ts` | Text limits, UTC calendar helpers, availability derivation, slot selection, RHF/Zod schema, payload builder, error classifier (pre-existing, used unchanged) |
| API services | `src/services/doctor.service.ts`, `src/services/appointment.service.ts` | `getPublicDoctorById`, `fetchAllPublicDoctorSlots`, `bookAppointment` through the single shared Axios `apiRequest` client (pre-existing, used unchanged) |
| Booking entry updated | `src/components/doctors/booking-card.tsx` | Guests → login with the booking page as `next`; patients → the booking page; non-patient roles keep the inline warning |

Reused design-system pieces: `Alert`, `Badge`, `Button` / `buttonVariants`, `Input`, `Label`, `Skeleton`, `FormTextarea`, `SubmitButton`, `ConsultationFee`, `DoctorAvatar`, `SpecializationBadge`, `AppointmentStatusBadge`, `PaymentStatusBadge`, `EmptyState`, `ErrorState`, `DoctorNotFound`, `useAsyncResource`, `useAuth`, `ROUTES`, `TYPOGRAPHY`, `formatCurrency`, `formatTimeRange`, `formatDate`, `humanizeEnum`.

---

## 1. Route, access and metadata

- **Next.js 16 conventions:** `params` is a `Promise<{ doctorId: string }>` and is awaited inside `BookAppointmentRoute` under `<Suspense fallback={<BookingSkeleton />}>`, so the shell can stream a two-column skeleton. `next build` emits `/patient/book-appointment/[doctorId]` as a Partial Prerender (`◐`) route.
- **Patient-only:** `(patient)/layout.tsx` wraps the page in `RoleGuard(["patient"])` + `DashboardLayout role="patient"`.
  - Guest → `ProtectedRoute` replaces to `/login?next=%2Fpatient%2Fbook-appointment%2F<doctorId>`; the booking form never renders. After signing in as a patient, `getPostLoginDestination` honors the safe `/patient/...` path and returns to the booking page.
  - Operator / admin → `RoleGuard` sends the user to `/unauthorized`; a non-patient login ignores a patient `next` and lands in its own workspace. Client guards are UX only — `POST /api/v1/appointments` remains protected by the backend `authenticate` + `authorize("patient")` middleware.
- **Invalid doctor id:** `isValidDoctorId` requires exactly 24 hexadecimal characters (uppercase accepted, canonicalized to lowercase). Malformed ids never reach the API and render `DoctorNotFound reason="invalid"`.
- **Doctor load failures:** `404` → `DoctorNotFound reason="not-found"`; `400` → invalid; network/timeout/5xx → retryable `BookingLoadError` ("We couldn't load this doctor's booking page") with **Try again** and **Back to Doctors** (`/doctors`). No raw backend messages are shown.
- **Metadata:** static `title: "Book Appointment"`, description, `robots: { index: false, follow: false }`.
- **Booking entry on the doctor profile:** `BookingCard` sends guests to `/login?next=%2Fpatient%2Fbook-appointment%2F<id>`; signed-in patients are routed to `/patient/book-appointment/<id>`; signed-in non-patients get the inline "Patient account required" warning and are never navigated to the booking route. Clicking **Book Appointment** itself never creates an appointment or reserves a slot.
- **Returning to the page starts fresh:** Next.js keeps previously visited route segments mounted but hidden and unmounts their effects while hidden. `BookingWorkspace` resets its per-visit state (confirmed appointment, selected date/slot, booking error, typed reason/symptoms) in that cleanup, so confirming a booking, viewing the doctor profile, and booking again shows a new empty booking form instead of the previous confirmation or medical notes.

---

## 2. Backend endpoints integrated

All requests go through the shared Axios client (`src/lib/api/client.ts`) — base URL, timeout, envelope guards, bearer-token attachment, no retries, no console logging.

| Purpose | Service | Endpoint | Notes |
| --- | --- | --- | --- |
| Doctor summary | `getPublicDoctorById(doctorId, signal)` | `GET /api/v1/doctors/:id` | `skipAuth: true` (public). Returns `data.doctor: PublicDoctorSummary`; shown fields: name, profile image (avatar with initials fallback), specialization, qualifications, consultation fee, clinics |
| Available dates (availability sweep) | `fetchAllPublicDoctorSlots(doctorId, {}, signal)` | `GET /api/v1/doctors/:doctorId/slots?page=<n>&limit=50` | `skipAuth: true`. The backend has no separate "available dates" endpoint, so every page is swept (max 20 pages × 50 = 1,000 slots) and deduplicated by id. `buildAvailableDates` keeps only `status === "available"` slots for this doctor on or after today (UTC) |
| Time slots for a chosen date | `fetchAllPublicDoctorSlots(doctorId, { date }, signal)` | `GET /api/v1/doctors/:doctorId/slots?page=<n>&limit=50&date=YYYY-MM-DD` | Requested only after a date is selected. `date` is the exact UTC calendar day. `selectSlotsForDate` keeps only slots for this doctor on that UTC day, sorted by `startTime`, `endTime`, `id`, preserving backend status |
| Create appointment | `bookAppointment(payload)` | `POST /api/v1/appointments` | Bearer token attached by the shared client (in-memory token). Body is rebuilt from an allow-list (`slotId`, optional non-empty `reasonForVisit` / `symptoms`). 201 with `data.appointment` is required; any 2xx without an appointment id becomes `ApiError` code `INVALID_BOOKING_RESPONSE` |

The booking flow never calls `PATCH`, payment, or user endpoints. `fetchAllPublicDoctorSlots` returns `{ slots, total, complete }`; `complete` is true only when the last page was reached, `meta.total` stayed consistent across pages, and the deduplicated count matches. When incomplete, the time selector shows a caption that some times may not be listed.

---

## 3. Booking flow and state

`BookingWorkspace` mounts only after the doctor is confirmed and owns all flow state:

| State | Purpose |
| --- | --- |
| `availabilityResource` (`useAsyncResource`) | Sweeps upcoming slots to derive backend-confirmed dates for `AppointmentDatePicker` |
| `selectedDate` | Chosen `YYYY-MM-DD` UTC day, or `null` |
| `slotsResource` (`useAsyncResource`) | Loads slots for `selectedDate` with `resetKey = doctorId:selectedDate:slotsRefreshToken`; before a date is chosen it settles empty without a request |
| `dateSlots` | `selectSlotsForDate` over the **latest** date-slot response |
| `selectedSlotId` + derived `selectedSlot` | The slot is derived from `dateSlots` by id **and** `status === "available"`; a stale id can never submit |
| `bookingError` | Result of `classifyBookingError`, rendered as an `Alert` |
| `bookedAppointment` | Real `AppointmentRecord` from the 201 response; when set, `BookingConfirmation` replaces the form |
| React Hook Form + `zodResolver(patientInformationSchema)` | `reasonForVisit`, `symptoms`; `isFormValid` derived via `safeParse`; `reset(EMPTY_PATIENT_INFORMATION)` on hidden cleanup |
| `submitLockRef` | Prevents duplicate booking requests even if Confirm is triggered twice before React re-renders |

**`canConfirm = selectedSlot !== null && isFormValid && !isSubmitting`.**

Steps as seen by the patient:

1. Doctor summary (`DoctorBookingSummary`) and step 1 date picker load.
2. Choose an available date → slots for that UTC day are fetched from the backend.
3. Choose an available time → the slot is highlighted, the summary updates, and Confirm enables if the form is valid.
4. Review read-only patient details and optionally add a reason and symptoms.
5. Confirm → `POST /api/v1/appointments` → on 201 the confirmation screen shows the real appointment.

### Component map

| Component | Responsibility |
| --- | --- |
| `DoctorBookingSummary` | Doctor avatar/name, specialization, professional title, qualifications, experience, listed consultation fee. All from `PublicDoctorSummary` |
| `AppointmentDatePicker` | Month calendar backed only by backend-confirmed dates: loading skeleton, error + **Try again**, empty state ("No available dates"), bounded month navigation, selected/disabled states, selected-date caption |
| `TimeSlotSelector` | Presentational slot grid for the selected day: prompt before date selection, loading skeleton, error + **Try again**, empty state, available/unavailable buttons (`aria-pressed`, disabled non-available slots), time range, mode badge, clinic name (resolved from the doctor's clinics), slot fee, selected indicator |
| `PatientInformationForm` | Read-only patient name, email, phone ("Not on file" + explanation) from `useAuth()`; editable `reasonForVisit` and `symptoms` via `FormTextarea` with character counters; `<form id="booking-form">` |
| `BookingSummary` | Sticky review card: doctor, date, time, consultation mode + clinic, patient, consultation fee, **Confirm Appointment** button (`form="booking-form"`), disabled-reason hint and payment note |
| `BookingConfirmation` | Success screen rendered only for a real 201 appointment (see Section 8) |
| `BookingSkeleton` | Route fallback / initial loading skeleton matching the two-column layout with `role="status" aria-live="polite" aria-busy="true"` |

---

## 4. Date picker rules

- **UTC calendar only:** dates are UTC calendar days (`YYYY-MM-DD`) because slots are stored at UTC midnight and the backend filters using UTC "today". Month grid is Monday-first (`buildUtcMonthGrid`), month labels use `Intl` with `timeZone: "UTC"` (e.g. `January 2027`), and day labels use `formatUtcLongDateLabel` (e.g. `Sunday, January 3, 2027`).
- **Only backend-confirmed availability:** an available date exists only if at least one `"available"` slot for this doctor exists on that UTC day on or after today. No dates are generated on the client.
  - Available days: interactive buttons with `aria-pressed` and a dot; accessible label `<Long date>, N available slot(s)`.
  - Past days: disabled buttons labelled `<Long date>, past date`.
  - Other days: disabled buttons labelled `<Long date>, no available slots`.
- **Bounded month navigation:** previous/next buttons move between month keys; navigation is clamped to the current UTC month on the left and the month of the latest available date on the right, with buttons disabled at those bounds. The initially visible month is the selected date's month, otherwise the first available date's month (or today's month).
- **States:** loading → calendar skeleton (`role="status"`, sr-only "Loading available dates…"); error → "We couldn't load available dates" with visitor-friendly copy and **Try again** (`reloadAvailability`); empty → "No available dates" state; success → calendar.
- **Selection:** clicking the same date is a no-op. Choosing a different date sets `selectedDate`, clears `selectedSlotId` and `bookingError`, and triggers the date-specific slots request. The selected date is echoed in the calendar caption ("Selected: …") and summary.

---

## 5. Time slot rules

- **Fetched after date selection:** `GET /api/v1/doctors/:doctorId/slots?date=<selectedDate>` via the paginated sweep. Before a date is chosen the section shows "Choose an available date first…" and no slot request is made.
- **Only valid slots:** `selectSlotsForDate` filters by doctor id and UTC date; the UI only allows choosing slots whose backend `status === "available"`. Any other status renders disabled with an "Unavailable" badge and cannot be selected.
- **Selected state:** selected slot gets `aria-pressed="true"`, highlighted styling and a "Selected" label. It is derived from the latest response, so after a refresh a disappeared slot is dropped automatically.
- **Slots reset on date change:** changing the date clears `selectedSlotId`; the summary shows "Not selected" for Time and Confirm is disabled until a new slot is chosen.
- **States:** loading → slot skeleton (`role="status"`, sr-only "Loading available times…"); error → "We couldn't load time slots" with **Try again** (`reloadDateSlots`); empty → "No available times on this date" with guidance to pick another date; partial sweep → caption that some times may not be listed.
- **Displayed per slot:** formatted 12-hour range (`9:00 AM – 9:30 AM`), consultation mode short label (`Online` / `In person`), clinic name when the slot's `clinicId` matches one of the doctor's active clinics, and the slot's `consultationFee` in BDT.
- The section subtitle repeats the selected day and notes that times are shown as published by the clinic.

---

## 6. Patient information and validation rules

- **Read-only patient details from the session:** name and email come from `useAuth().user` via `buildBookingPatient`. The backend `User` has no phone field, so the phone input shows "Not on file" with the note "Phone numbers aren't stored in CareSync patient accounts yet, so none is shared with this booking." These three inputs are `readOnly` (`aria-readonly="true"`), have no `name` attribute and are never submitted.
- **Editable fields (React Hook Form + Zod `patientInformationSchema`):**

| Field | Rules | Notes |
| --- | --- | --- |
| `reasonForVisit` | Optional string, trimmed, max **1000** characters | Character counter "N / 1000 characters" turns destructive when over limit; Zod error "Reason for visit must be at most 1000 characters." |
| `symptoms` | Optional string, trimmed, max **2000** characters | Character counter "N / 2000 characters"; Zod error "Additional notes must be at most 2000 characters." |

- The schema mirrors the backend body rules (`reasonForVisit` max 1000, `symptoms` max 2000, both optional). Validation mode is `onTouched`; the summary's `isFormValid` check uses `safeParse` on the watched values, so over-limit text disables Confirm immediately even before the field is blurred.
- Textarea character counters count trimmed characters. Required indicator is not shown; both fields are labelled optional.
- **Confirm enablement hints** shown under the Confirm button while disabled:
  - No date: "Choose an available date to continue."
  - Date chosen, slots loading: "Loading available times for the selected date…"
  - Slots error: "Time slots couldn't be loaded. Use Try again to reload them."
  - No slots returned: "No times are available on the selected date. Choose another date."
  - Slots loaded, none chosen: "Choose an available time slot to continue."
  - Invalid form: "Review the highlighted fields to continue."
  - Enabled: "No payment is collected on this page. You'll receive an appointment reference once booking succeeds."
- Editable fields are disabled while a request is in flight.

---

## 7. Summary and exact request payload

`BookingSummary` lists:

- **Doctor** — name + specialization.
- **Date** — selected long UTC date or "Not selected".
- **Time** — formatted range of the selected slot or "Not selected".
- **Consultation** — mode label (+ clinic name) or "Not selected".
- **Patient** — session name, email and phone ("Phone not on file").
- **Consultation fee** — once a slot is selected, the **slot's** `consultationFee` (the amount the backend copies onto the appointment); before a slot exists, the doctor's listed `consultationFee` with a caption explaining the exact fee is shown after choosing a time. BDT formatting via `formatCurrency`.
- **Confirm Appointment** — a real submit button associated with `#booking-form` through the HTML `form` attribute, so it sits in the sticky sidebar on desktop and at the bottom of the page on mobile.

`buildBookAppointmentPayload(slotId, values)` + `bookAppointment` send **only** these keys:

```json
{
  "slotId": "00000000000000000000a001",
  "reasonForVisit": "Follow-up consultation",
  "symptoms": "Occasional headaches for two weeks"
}
```

- `reasonForVisit` / `symptoms` are trimmed and omitted when empty. `consultationMode` is not sent by the booking page — the backend derives the mode and fee from the slot.
- Never sent: patient id, name, email, phone, doctor id, date, time, price/fee, status or payment status. Identity comes from the bearer token; everything else is derived by the backend from `slotId`.
- A hard duplicate-submission guard (`submitLockRef`) plus `isSubmitting` prevents parallel or repeated POSTs while a booking request is in flight. `handleSubmit` validates with the same Zod schema before the request.

---

## 8. Booking outcomes and error handling

`classifyBookingError` maps normalized `ApiError`s to safe copy and UI actions:

| Backend condition | Kind / UI | What the page does |
| --- | --- | --- |
| 201 with `data.appointment` | Success | Shows `BookingConfirmation` with the real appointment (see below) |
| `409 SLOT_NOT_AVAILABLE`, `SLOT_ALREADY_BOOKED`, `SLOT_NOT_FOUND`; `400 PAST_SLOT_NOT_ALLOWED`, `SLOT_MODE_MISMATCH` | `slot-conflict` → warning alert "That time slot is no longer available" | Clears `selectedDate` and `selectedSlotId`, bumps the slots refresh token, reloads the availability sweep (and the date-slot resource), and asks the patient to choose another date/time. **Typed reason/symptoms are preserved**; Confirm is disabled until a new date and slot are chosen. A taken slot disappears from the refreshed calendar counts and slot list |
| `400` / `422` validation (e.g. `FIELD_NOT_ALLOWED`, invalid text) | `validation` → destructive alert "Please review your booking details" | Field-level errors for `reasonForVisit` / `symptoms` are attached inline via `setError` (backend `INVALID_TEXT` maps to the max-length messages; other messages for those fields are shown as returned). Stays on the form with selection and slot preserved. Confirm becomes available again |
| `401` | `session-expired` | The shared API client clears the in-memory token and emits session expiry; `AuthProvider` becomes `unauthenticated`, `SessionExpiryRedirect` in `AppProviders` sends the patient to `/login?next=%2Fpatient%2Fbook-appointment%2F<doctorId>` with expired-session feedback. The login page shows "Your session has expired" and a patient sign-in returns to the booking page (fresh form) |
| `403 DOCTOR_NOT_APPROVED` / `DOCTOR_INACTIVE` | `forbidden` → warning alert "This doctor isn't accepting appointments" | No availability refresh; booking not confirmed |
| `403` (other) | `forbidden` → warning alert "A patient account is required" | Safe copy; no booking confirmed |
| `CLINIC_INACTIVE` | `unavailable` → warning alert "This clinic isn't accepting appointments" | No booking confirmed |
| `429` | `rate-limited` → warning alert "Too many booking attempts" | Asks the patient to wait before retrying |
| Network / timeout | `network` → destructive alert "Connection problem" | "We couldn't confirm whether your booking reached CareSync. Check your connection, then review My Appointments before trying again." — never claims success or failure |
| `5xx` / 2xx without an appointment (`INVALID_BOOKING_RESPONSE`) | `server` → destructive alert | "CareSync is temporarily unavailable" / "We couldn't confirm your appointment"; no confirmation screen unless a real appointment id was returned |
| Anything else | `unknown` → destructive alert "We couldn't book your appointment" | Generic safe copy; no confirmation |

- The alert is rendered in the form column above the patient form; warnings use the warning variant (triangle icon), destructive errors use the destructive variant.
- The booking is **never** considered complete without the 201 body containing a real appointment with a non-empty id (`bookAppointment` enforces this and the confirmation renders only from that object).
- A failed request leaves the form values in place, clears the in-flight lock, and never navigates to the confirmation screen.

---

## 9. Confirmation screen rules

`BookingConfirmation` renders only when `bookedAppointment` is the real `AppointmentRecord` returned by the API:

- Heading **"Appointment booked successfully"** (the appointment is typically `pending`, so it does not claim confirmed status).
- **Appointment ID** — the backend-generated `appointment.id` in a dashed reference panel (selectable text).
- Doctor name/specialty/avatar and the appointment's real **date** (UTC), **time**, **consultation mode**, **consultation fee** and **clinic** (resolved from the doctor profile's clinics when `clinicId` matches).
- Real **status** and **payment status** badges from `APPOINTMENT_STATUS_META` / `APPOINTMENT_PAYMENT_STATUS_META` (e.g. `Pending`, `Unpaid`). Nothing is assumed or upgraded; an unpaid appointment is never shown as paid.
- Info note: "No payment was collected on this page. Your appointment's current payment status is **<payment status label>**."
- **View My Appointments** → `/patient/appointments` (`ROUTES.patient.appointments`); the My Appointments page (implemented in Part 05C; see [`patient-appointments.md`](patient-appointments.md)) lists the patient's real upcoming and history appointments including this one. (In Part 05B this link pointed to `/patient/dashboard` because the appointments page did not exist yet.)
- **Back to doctor profile** → `/doctors/<id>`.
- No payment form, payment initiation, or payment redirect is implemented or simulated.

---

## 10. Security and privacy

- **No token exposure:** the access JWT lives only in the in-memory session store of the shared API client; it is never written to `localStorage`, `sessionStorage`, or cookies, never put in URLs, and never logged. Public doctor/slot requests pass `skipAuth: true` so no token is attached and a public failure cannot expire the session.
- **No client-trusted values:** price, patient identity, doctor, date/time and status are never accepted from form input; the request body is allow-listed to `slotId` and optional trimmed `reasonForVisit` / `symptoms`. The backend derives everything else and enforces auth/role/atomic slot booking.
- **Minimal medical data:** only optional free-text reason/symptoms are collected for the booking; the form is reset on hidden-route cleanup so notes do not linger for the next booking, and nothing is stored in browser storage by the client.
- **Safe errors:** user-facing copy comes from fixed mappings/sanitized visitor messages; raw server stacks, status codes, tokens and request payloads are never rendered or logged.
- **Mock/test data isolation:** no credentials, fake doctors, or mock servers exist in the repository; runtime verification used a temporary mock API outside the repo.

---

## 11. Responsive behavior and accessibility

| Area | Mobile (< 640) | Tablet / small desktop (640–1023) | Desktop (≥ 1024) |
| --- | --- | --- | --- |
| Layout | Single column: header → doctor card → date → time → error alert → patient form → summary; Confirm at the bottom | Single column, wider cards | Two columns `minmax(0,1fr)` + `340px` (xl: `380px`): form steps left, summary sticky (`top-24`) right |
| Confirm button | Full width of the summary card content area | Full width | Full width of the sidebar card |
| Slot grid | One slot per row | Two columns | Two columns |
| Calendar | 7-column grid, compact cells (`h-10`) | `h-11` cells | `h-11` cells |
| Overflow | No horizontal overflow at 390 px (verified) | — | No horizontal overflow at 1280 px (verified) |

Accessibility:

- One `h1` ("Book an appointment", or confirmation heading / state heading); each step is a labelled `section` (`aria-labelledby` pointing at its `h2`); summary is an `aside aria-label="Booking summary"`.
- Date and slot choices are native buttons with `aria-pressed` for selected state and descriptive `aria-label`s for dates (including slot count or "past date" / "no available slots"); non-available slots are natively disabled.
- The Confirm button is linked to its hint via `aria-describedby`; loading skeletons expose `role="status"`, `aria-live="polite"`, `aria-busy="true"` and sr-only text; errors/empty states use the shared `ErrorState`/`EmptyState` patterns; booking errors use `Alert`.
- All icons are decorative (`aria-hidden="true"`); focus-visible rings come from the design-system classes; keyboard order follows the visual flow and Confirm remains reachable by keyboard even though it sits outside the `<form>` (`form` attribute).
- Metadata is `noindex`; no sensitive data is placed in the URL.

---

## 12. Verification

> **Part 05C update:** this section is the historical Part 05B verification record. After Part 05C, **View My Appointments** on the confirmation screen links to `/patient/appointments` (the page now exists; see [`patient-appointments.md`](patient-appointments.md)); the bullet below notes the Part 05B target where it was checked.

### Static checks (run in `client/`)

- `npm run typecheck` (`next typegen && tsc --noEmit`) — clean.
- `npm run lint` (ESLint) — clean.
- `npm run build` — clean; route table includes `◐ /patient/book-appointment/[doctorId]` (Partial Prerender).

### Runtime browser verification (24/24 checks passed)

Production build served with `npm run start -- -p 3100`, headless Chrome (159) driven through CDP, against a temporary contract-accurate mock API on `:5001` implementing the verified endpoints (`GET /doctors/:id`, paginated `GET /doctors/:id/slots` with `date`, `POST /appointments` with auth, slot conflict and field errors) — no database touched, harness files kept outside the repository. Mock "today" was `2027-01-02` UTC; available mock dates were `2027-01-03` (3 slots: 09:00 online 800, 10:00 in-person 850, 12:00 conflict slot), `2027-01-05` (2 slots), `2027-02-11` (1 slot, next month), plus today 16:00.

Verified checks:

- **Access:** guest opening the booking URL → `/login?next=%2Fpatient%2Fbook-appointment%2F<id>`, no booking form; guest clicking **Book Appointment** on the doctor profile → same login URL; patient login returns to the booking page; operator login with the patient `next` lands on `/operator`; no token in `localStorage` / `sessionStorage` / cookies at any checkpoint.
- **Initial page:** doctor name, specialty, qualifications, fee, steps and section headings from the API; Confirm disabled with "Choose an available date to continue."; summary shows session patient (`Nusrat Jahan`, `patient@example.com`, phone not on file) and the doctor's listed fee.
- **Calendar:** past day disabled with "past date" label; future day without slots disabled with "no available slots"; available days enabled with correct slot counts; previous-month disabled in the current month; next-month navigation shows the `2027-02-11` slot and next-month is then disabled; navigating back restores the current month.
- **Responsive:** at 1280×900 two columns with sticky summary to the right (left column right edge 836px, aside left 868px, Confirm 330px wide); at 390×844 single column (aside below form), no horizontal overflow, Confirm spans the full summary content width (316/316px).
- **Date + slot selection:** selecting `2027-01-03` issues a slots request containing `date=2027-01-03`, renders 3 slots with times/modes/clinic/fees; selecting 10:00 marks `aria-pressed="true"` + "Selected", updates summary Time/Mode/Clinic and fee to `BDT 850` (slot fee override), and enables Confirm; changing to `2027-01-05` loads 2 slots, clears selection, shows "Not selected" and disables Confirm again.
- **Form and validation:** read-only patient inputs (name/email/"Not on file") are `readOnly` and have no `name`; only `reasonForVisit` and `symptoms` textareas are submutable; 1001-char reason disables Confirm, shows the Zod max-length error, "1001 / 1000 characters" counter and "Review the highlighted fields to continue."; fixing it re-enables Confirm; 2001-char symptoms likewise disables Confirm and shows the symptoms error; valid text re-enables. No booking request is sent while invalid.
- **409 conflict:** submitting the 12:00 conflict slot sends exactly one `POST /api/v1/appointments` with body keys `["reasonForVisit","slotId","symptoms"]`, the exact slot id, bearer token `Bearer mock-patient-token`, no doctor/patient id or fee; response 409 shows the warning "That time slot is no longer available", refreshes the availability sweep, clears date/time selection, disables Confirm, preserves typed reason/symptoms, and after refresh `2027-01-03` shows 2 available slots with 12:00 no longer listed.
- **201 success:** booking the 09:00 slot creates the real appointment (`status: pending`, `paymentStatus: unpaid`, backend-derived patient id, clinic, slot fee 800, reason/symptoms); confirmation shows "Appointment booked successfully", the real id `00000000000000000000c001`, doctor/specialty, date, time, mode, `BDT 800`, clinic + address, `Pending` and `Unpaid` badges, the "No payment was collected on this page … Unpaid" note, **View My Appointments** → `/patient/dashboard` (Part 05B; since Part 05C it links to `/patient/appointments`) and **Back to doctor profile** → `/doctors/<id>`; booking form is gone; exactly one POST per attempt (2 total: 1 conflict + 1 success).
- **Return visit:** **Back to doctor profile** navigates client-side keeping the session; **Book Appointment** as the signed-in patient navigates straight to the booking page and starts fresh (no stale confirmation, no old date/slot/text, Confirm disabled) — this caught and fixed a real bug where Next's preserved hidden route state re-showed the previous confirmation.
- **Backend validation error:** `POST` returning `400` with an `INVALID_TEXT` field detail shows the destructive "Please review your booking details" alert and inline field message, keeps the user on the booking form with the slot selected, allows retry, and creates no appointment.
- **Session expiry:** `401` on booking redirects to `/login?next=%2Fpatient%2Fbook-appointment%2F<id>` with the "Your session has expired" message, no booking form and no appointment created.
- **Runtime health:** zero uncaught exceptions, zero console errors/warnings; network log observed 201, 400, 401 and 409 from `/api/v1/appointments`.

### Not covered by the runtime pass

- No live backend/MongoDB Atlas end-to-end run was performed from this environment (mock only; the server's own test suite covers the backend endpoints).
- No automated client unit/component/E2E test framework exists in the repository, so no unit tests were added or run.
- The following states were implemented and type-checked/linted but **not** exercised in the browser pass: doctor `404`/invalid-id page states and doctor load failure retry; availability sweep error/empty and multi-page (>50 slots) sweep; date-slot loading/error retry/empty-for-day/partial-list caption; non-available slot status in a payload; non-patient direct navigation to the booking route; `403` (`DOCTOR_NOT_APPROVED`, `DOCTOR_INACTIVE`, generic), `CLINIC_INACTIVE`, `429`, network/timeout, `5xx` and malformed-2xx booking responses; payment statuses other than `unpaid`; manual screen-reader and Firefox/Safari passes.

---

## 13. Remaining backend dependencies and follow-ups

- **Phone number:** backend `User` has no phone field; the form shows "Not on file" and explains why. A phone field requires a backend contract change; nothing is invented or sent.
- **My Appointments pages:** implemented in Part 05C at `/patient/appointments` and `/patient/appointments/[id]` (see [`patient-appointments.md`](patient-appointments.md)); **View My Appointments** on the confirmation screen now links to `/patient/appointments`.
- **Payments:** no payment initiation/processing is implemented; appointments are created with the backend's real `unpaid` status. A payment flow (e.g. SSLCommerz) is a separate future feature.
- **Availability source:** there is no backend "available dates" endpoint, so the page sweeps all upcoming slots (max 20 pages × 50 = 1,000; incomplete sweeps show a partial-list caption and dates beyond the cap are not offered). A date-summary endpoint or a backend date filter would be more efficient for very large schedules.
- **Session persistence / refresh:** the session remains memory-only; after a 401 the patient signs in again and the booking page starts fresh (form/selection are not restored). HttpOnly cookies + refresh tokens are backend dependencies.
- **Doctor-id change within the same route instance:** the route awaits `doctorId` per navigation and remounts the workspace by doctor id; the same preserved-route cleanup clears previous state when a patient books a different doctor.
