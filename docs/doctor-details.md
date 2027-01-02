# CareSync Doctor Details (`/doctors/[id]`)

Part 04C — public doctor profile and booking entry point. The route lives at `src/app/(public)/doctors/[id]/page.tsx` inside the existing `(public)` route group, so it is publicly accessible without any route guard and renders with the shared `PublicNavbar` and `PublicFooter`. No backend change was made for this stage.

The page has two layers:

| Piece | File | Why |
| --- | --- | --- |
| Route shell + metadata | `src/app/(public)/doctors/[id]/page.tsx` | Static breadcrumb, dynamic `generateMetadata`, `Suspense` boundary + `DoctorDetailsSkeleton` fallback, reads the runtime `params` Promise inside an async child |
| Client island | `src/components/doctors/doctor-details.tsx` | Validates the id, loads the doctor and then the public slots list, renders profile / states / booking / availability |
| Presentational sections | `doctor-profile-header.tsx`, `doctor-information.tsx`, `doctor-availability.tsx`, `booking-card.tsx`, `doctor-details-skeleton.tsx`, `doctor-not-found.tsx` | Profile header, information cards, availability list, sticky booking card, skeletons, invalid/not-found states |
| Pure helpers | `src/lib/doctor-details.ts` | ObjectId validation, grouping only backend-confirmed `"available"` slots by UTC day, schedule summary |
| API service | `src/services/doctor.service.ts` | `getPublicDoctorById` and `listPublicDoctorSlots` through the shared Axios `apiRequest` client with `skipAuth: true` |

Reused design-system pieces: `Breadcrumbs`, `ErrorState`, `EmptyState`, `Button`, `Badge`, `Skeleton`, `DoctorAvatar`, `DoctorRating`, `SpecializationBadge`, `ConsultationFee`, `StatusBadge`, `useAsyncResource`, `useAuth`, and the auth redirect helpers.

---

## 1. Route and metadata

- **Next.js 16 conventions:** `params` is a `Promise<{ id: string }>`. `generateMetadata` awaits it directly; the page passes the Promise to an async child under `Suspense` so the static shell (breadcrumb + skeleton) can be prerendered. `next build` reports `/doctors/[id]` as a Partial Prerender (`◐`) route.
- **Direct navigation / refresh:** the route is a normal dynamic segment; opening the URL directly, refreshing, or sharing the link works. The client island reads the id from the route segment and fetches fresh data after mount.
- **Public access:** there is no `RoleGuard`. All doctor and slot requests use `skipAuth: true`, so no `Authorization` header is sent and a `401` never affects a signed-in visitor's session.
- **Id validation:** `isValidDoctorId` requires exactly 24 hexadecimal characters (MongoDB ObjectId). Uppercase hex is accepted and canonicalized to lowercase. Malformed ids never reach the API.
- **Dynamic metadata (`generateMetadata`):**
  - Valid doctor → title `<Name> — <Specialization>` (root template appends `· CareSync`), description built only from public fields (`professionalTitle`, `specialization`, `experienceYears`, formatted `consultationFee`), canonical `/doctors/<id>`, Open Graph and Twitter cards.
  - Invalid id / `404` / `400` → title `Doctor not found`, generic not-found description, `robots: { index: false, follow: true }`.
  - Other metadata failures (network / timeout / 5xx) never throw: fallback title `Doctor details` and generic description; the page itself renders the retryable error state.
  - Metadata lookups are bounded by a 4-second `AbortSignal.timeout` so a slow API cannot stall the response.

---

## 2. Backend contract integrated

Only verified endpoints from `server/src/modules/doctor` and `server/src/modules/slot` are used:

| Purpose | Service | Endpoint | Notes |
| --- | --- | --- | --- |
| Doctor profile | `getPublicDoctorById(doctorId, signal)` | `GET /api/v1/doctors/:id` | Approved + active doctors only; returns `data.doctor: PublicDoctorSummary`. `404` → not-found state, `400` → invalid-id state, other failures → retryable error |
| Published availability | `listPublicDoctorSlots(doctorId, { limit: 50 }, signal)` | `GET /api/v1/doctors/:doctorId/slots?limit=50` | Called only after the doctor is confirmed. Backend returns upcoming `"available"` slots for approved + active doctors sorted by date/start time, with `meta.total`. `limit=50` is the backend maximum (`slot.validation.ts`) |

Both calls go through the single shared `apiRequest` client (`src/lib/api/client.ts`), so base URL, timeout, envelope validation and `ApiError` normalization are shared with the rest of the app. No API client was duplicated and no doctor or slot records are hardcoded.

### Doctor fields displayed

Source: `PublicDoctorSummary` (`client/src/types/doctor.ts`, mirrored from `server/src/modules/doctor/doctor.service.ts`).

| Field | Where it is shown |
| --- | --- |
| `profileImage` | `DoctorAvatar` in the profile header; falls back to initials (e.g. "AR") or a person icon when missing/broken |
| `name` | `h1` in the profile header and the booking card |
| `professionalTitle` | Subtitle under the name |
| `specialization` | `SpecializationBadge` in header/booking card, Specialty row in Professional information |
| `qualifications[]` | Header summary + Qualification rows in Professional information |
| `experienceYears` | "12 years" in header + Experience row |
| `consultationFee` | Formatted BDT amount in header, Professional information and booking card |
| `bio` | Professional bio paragraph in the profile header |
| `languages[]` | Languages badges in "About \<name\>" |
| `clinics[]` (`name`, `address`, `city`) | Practice locations in "About \<name\>" and clinic labels on slot cards |
| `averageRating`, `totalReviews` | Real `DoctorRating`; shows "No reviews yet" when there are no reviews (never invents stars) |
| `isAvailable` | Availability status badge (`Available` / `Currently unavailable`) in header and booking card |

No ratings, reviews, qualifications, experience or other values are fabricated. Missing optional fields render explicit fallbacks ("Not listed", "No languages listed", "No active clinic affiliations are listed", "No professional bio has been provided yet."). Sensitive fields (`email`, `licenseNumber`, `licenseDocuments`, user ids) are not part of the public payload and are never requested or displayed.

---

## 3. Page composition

1. **Breadcrumb** — `Breadcrumbs` (`nav aria-label="Breadcrumb"` → ordered list): *Home* (`/`) → *Find Doctors* (`/doctors`) → *Doctor Details* (`aria-current="page"`). Truncating labels keep it on one line on narrow screens.
2. **Profile header** (`DoctorProfileHeader`) — avatar, name, professional title, specialization badge, availability badge, real rating, a three-column facts list (Qualification, Experience, Consultation fee) and the Professional bio.
3. **About \<name\>** (`DoctorInformation`) — Languages badges and Practice locations (active clinics with address/city).
4. **Professional information** (`DoctorInformation`) — definition list with Qualification, Specialty, Experience and Consultation fee.
5. **Booking card** (`BookingCard`) — right sidebar on desktop (`lg:sticky lg:top-24`), below the profile information on mobile/tablet. Shows doctor name, specialization, availability badge, consultation fee from the profile, availability summary derived from the slots response, the full-width **Book Appointment** button, and a polite live region for booking notices.
6. **Availability** (`DoctorAvailability`) — available days (UTC calendar day labels) with slot cards showing formatted time range, consultation mode (`Online` / `In person`), clinic name and slot fee. Slots are not clickable and nothing is marked as booked or reserved.

Layout: CSS grid `lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]` with `lg:items-start`. The left column holds the header + information in row 1 and availability in row 2; the booking aside occupies column 2 across both rows. Below `lg` everything stacks in DOM order: header → information → booking card → availability.

---

## 4. Availability handling

- **Only backend-confirmed availability is shown.** `groupAvailableSlotsByDay(slots, doctorId)` keeps only slots with `status === "available"` whose `doctorId` matches the profile, drops unparseable dates, groups them by UTC calendar day (`date.toISOString().slice(0, 10)`) and sorts days ascending and slots by `startTime`, `endTime`, `id`. The backend already filters to `"available"`; the client guard prevents a booked/blocked slot from ever rendering if one appeared in a payload.
- **Timezone / format:** slot dates are stored by the backend as UTC midnight, so day labels use `formatWeekday(..., { timeZone: "UTC" })` (e.g. `Tue, Jan 5, 2027`). Times are 24-hour `HH:MM` strings from the backend formatted for display (`9:00 AM – 9:30 AM`) without shifting time zones.
- **Totals:** `meta.total` from the backend drives the "N available slots" badge and the "Showing the next X of N available slots" caption when more than the 50-slot page were returned. The booking card summary is built only from loaded data, e.g. `Next: Tue, Jan 5, 2027 at 9:00 AM · 3 available slots`.
- **States:**
  - Loading → `DoctorAvailabilitySkeleton` inside a `role="status" aria-busy="true"` wrapper; booking card shows "Checking published availability…".
  - Error (5xx/network/timeout) → `ErrorState` "We couldn't load availability" with visitor-friendly copy and a **Try again** button (re-runs only the slots request); booking card explains "Availability couldn't be loaded. Use Try again in the Availability section." No raw server text, status codes or endpoints are shown.
  - Empty (`slots: []`) → `EmptyState` "No upcoming availability" with "This doctor has no published available consultation slots right now. Please check back later."; booking card summary reads "No upcoming availability".
- **No appointment creation or slot reservation happens on this page.**

---

## 5. Booking navigation flow

`BookingCard` uses the existing `useAuth()` provider from `AuthProvider`; no second auth state is created.

| Visitor state when **Book Appointment** is pressed | Behavior |
| --- | --- |
| Auth provider is still restoring an in-memory session (`status === "loading"`) | Button is disabled and labelled "Checking your session…" so a signed-in patient is never misclassified as a guest |
| Guest / unauthenticated | `router.push(buildLoginHref(ROUTES.patient.bookAppointment(doctorId)))` → `/login?next=%2Fpatient%2Fbook-appointment%2F<id>` (validated by `src/lib/auth/redirect.ts`). After signing in, `getPostLoginDestination` returns patients to the booking page (and operators/admins to their own workspace) |
| Authenticated patient | `router.push(ROUTES.patient.bookAppointment(doctorId))` → `/patient/book-appointment/<id>`, where a published slot is chosen and `POST /api/v1/appointments` is called only when the patient confirms (see [`docs/appointment-booking.md`](appointment-booking.md)) |
| Authenticated non-patient (operator/admin) | Inline warning notice "Patient account required", naming the signed-in role and linking to that role's portal (`/operator` or `/admin`); no appointment is created and no navigation occurs |
| Unknown runtime role | Same warning with fallback copy "a non-patient account" and no portal link |

Notices are keyed to the current session (`status:user id:role`) so a stale notice disappears if the session changes. Pressing the button on the profile page never sends an appointment request; no fake booking confirmation or modal exists.

**Booking flow (implemented in Part 05B):** the full booking page lives at `/patient/book-appointment/[doctorId]` and is documented in [`docs/appointment-booking.md`](appointment-booking.md), including its endpoints, slot selection, validation, error/conflict handling, confirmation and verification. `client/docs/authentication.md` documents the login `next` contract; `server/docs/appointment-booking.md` documents the backend appointment endpoint it calls.

---

## 6. Loading, error and not-found states

| Situation | What the visitor sees |
| --- | --- |
| Route shell streaming / initial load | `DoctorDetailsSkeleton`: two-column skeleton matching header, information cards, booking card and availability; `role="status" aria-live="polite" aria-busy="true"` with sr-only "Loading doctor profile" |
| Doctor request in flight | `DoctorDetailsSkeleton` (the island's own initial loading state); the booking card is not rendered until the doctor exists |
| Slots request in flight | Profile + booking card already visible; availability section shows `DoctorAvailabilitySkeleton`; booking card says "Checking published availability…" |
| Invalid doctor id | `DoctorNotFound reason="invalid"`: heading "This doctor link isn't valid", explanation, **Back to Doctors** link (`/doctors`); no API request |
| Missing / non-public doctor (`404`) | `DoctorNotFound reason="not-found"`: heading "Doctor not found", explanation, **Back to Doctors** link; slots are never requested. The backend's exact reason (missing, pending, inactive) is not disclosed |
| Doctor API failure (5xx, network, timeout, unexpected payload) | `ErrorState` inside a labelled section: "We couldn't load this doctor's profile", safe message from `useAsyncResource` (network/timeout → connection copy; server → "CareSync is having trouble loading this right now. Please try again in a moment."; otherwise generic), **Try again** button (repeats the doctor request and recovers in place when it succeeds) and **Back to Doctors** link. Raw backend messages are never rendered |
| Availability API failure | See Section 4; profile remains usable and availability has its own retry |

Stale-response safety: both resources use `useAsyncResource` with `resetKey` set to the doctor id, so navigating between profiles aborts superseded requests and ignores late responses. Canceled requests are not shown as errors.

---

## 7. Accessibility and SEO

- Semantic landmarks come from the public layout (`header`, `main#main-content`, `footer`) plus one `main`; the page has exactly one `h1` (doctor name, or the state heading for invalid/not-found/error), `h2` section headings, and `h3` sub-headings for slot days.
- Breadcrumb uses `nav[aria-label="Breadcrumb"]`, an ordered list, and `aria-current="page"` on the current item.
- The booking card is an `aside` labelled by its heading; availability is a `section` labelled by its heading.
- The profile image is rendered by `DoctorAvatar` as a decorative image (`alt=""`, wrapper `aria-hidden="true"`) because the doctor's name is immediately adjacent in the `h1`; the initials fallback carries no extra announcement. Decorative icons are `aria-hidden`.
- The booking button has an explicit accessible name (`Book appointment with <doctor name>`), is disabled only while the session is being checked, and is linked to its hint via `aria-describedby`. Booking feedback is announced through a persistent polite live region.
- Availability loading uses `role="status" aria-busy="true"`; errors use `role="alert"`; retry and back controls are real buttons/links with visible `focus-visible` rings from the design system.
- Keyboard order follows the visual flow; all interactions are native buttons/links (`Link`) with no keyboard traps; slot cards are informational, not interactive.
- Metadata: doctor-specific title/description, canonical URL, Open Graph/Twitter tags, and `noindex, follow` for invalid/missing doctors. Only public doctor fields are used — no email, license data or internal ids beyond the public profile id.

---

## 8. Responsive behavior

| Area | Mobile (< 640) | Tablet (640–1023) | Desktop (≥ 1024) |
| --- | --- | --- | --- |
| Layout | Single column: header → about/professional info → booking card → availability | Single column, wider cards; booking card below info | Two columns: left info + availability, right sticky booking card (`top-24`) |
| Booking button | Full width of the card's content area | Full width | Full width of sidebar card |
| Availability slots | One slot card per row | Two-column slot grid | Two-column slot grid |
| Breadcrumb | Single line with truncation | Single line | Single line |
| Overflow | No horizontal overflow at 360 / 390 px (including long names/qualifications) | No overflow at 768 px | No overflow at 1024 / 1280 px |

---

## 9. Files

| File | Role |
| --- | --- |
| `src/app/(public)/doctors/[id]/page.tsx` | Dynamic route shell, `generateMetadata`, Suspense + skeleton |
| `src/components/doctors/doctor-details.tsx` | Client island: id validation, doctor load, slots load only after doctor success, layout and states |
| `src/components/doctors/doctor-profile-header.tsx` | Profile header with avatar, facts and bio (`formatExperience` helper) |
| `src/components/doctors/doctor-information.tsx` | About \<name\> (languages, practice locations) and Professional information |
| `src/components/doctors/doctor-availability.tsx` | Availability days/slots, loading/empty/error states |
| `src/components/doctors/booking-card.tsx` | Sticky booking card and auth-aware Book Appointment behavior |
| `src/components/doctors/doctor-details-skeleton.tsx` | Route skeleton and availability skeleton |
| `src/components/doctors/doctor-not-found.tsx` | Invalid-id and not-found states |
| `src/components/doctors/index.ts` | Barrel exports for the new components |
| `src/lib/doctor-details.ts` | `isValidDoctorId`, `groupAvailableSlotsByDay`, `summarizeAvailability` |
| `src/services/doctor.service.ts` | Extended with `getPublicDoctorById` and `listPublicDoctorSlots` |
| `docs/doctor-details.md` | This document |
| `docs/appointment-booking.md` | Part 05B booking page documentation (linked from the booking card); `booking-card.tsx` was updated in Part 05B to route guests to login with the booking `next` and patients to the booking page |
| `docs/doctors.md`, `docs/homepage.md`, `README.md`, root `README.md` | Updated to link to the implemented profile page and document the remaining booking dependency |

Existing files reused without modification: `components/dashboard/breadcrumbs.tsx`, `components/feedback/error-state.tsx`, `components/feedback/empty-state.tsx`, `components/healthcare/doctor-avatar.tsx`, `components/healthcare/doctor-rating.tsx`, `components/healthcare/specialization-badge.tsx`, `components/healthcare/consultation-fee.tsx`, `components/shared/status-badge.tsx`, `hooks/use-async-resource.ts`, `providers/auth-provider.tsx`, `lib/auth/redirect.ts`, `lib/format.ts`, `constants/roles.ts`, `constants/routes.ts`, `constants/appointment.ts`.

---

## 10. Verification summary (Part 04C)

- **Static checks (in `client/`):** `npx tsc --noEmit` clean; `npm run lint` clean; `npm run build` clean, with `/doctors/[id]` emitted as a Partial Prerender route (`◐ /doctors/[id]`).
- **Backend contract tests (in `server/`):** `npm test` → 129/129 passing (includes public doctor detail and public doctor slots coverage).
- **Browser verification (84/84 checks passed):** production build served on `:3100`, headless Chrome via CDP, against a temporary contract-accurate mock API on `:5001` (no database touched; mock server and browser profile lived outside the repository):
  - **Valid profile:** doctor-specific title/description/canonical, single `h1`, name/title/specialization/qualifications/12 years/fee/bio, real "No reviews yet" state, avatar initials fallback as decorative, languages and clinic location, professional information rows, breadcrumb links + `aria-current`, only backend-confirmed available slots (booked slot filtered out), UTC day labels and formatted times/modes/fees/clinics, booking card content and schedule summary, sticky aside + two-column layout on desktop, accessible Book Appointment button, unauthenticated `GET /doctors/:id` and `GET /doctors/:id/slots?limit=50` requests.
  - **Guest booking:** redirects to `/login?next=%2Fdoctors%2F<id>`; patient sign-in returns to the profile; patient Book Appointment shows the honest "Online booking isn't available yet" notice in the live region with a patient-dashboard link (verified as `/patient` in Part 04C; since Part 05A the link target is `/patient/dashboard`, which the `307` from `/patient` also resolves to), stays on the profile, and makes no `/appointments` call.
  - **Operator/admin:** sign-in ignores the doctor `next` and lands on `/operator` or `/admin`; returning to the profile (SPA history keeps the in-memory session) and pressing Book Appointment shows "Patient account required" with the matching portal link; no appointment is created.
  - **Invalid / missing:** invalid id shows "This doctor link isn't valid" with no API call; missing id shows "Doctor not found" with no raw backend text and no slots request; both have `noindex, follow` metadata and a working Back to Doctors link.
  - **API errors and retry:** doctor 500 shows friendly profile error copy (no raw server message), Try again repeats the request, and a doctor that recovers on retry loads normally; slots 500 shows the availability error with independent retry while the profile and booking card remain visible; empty slots show "No upcoming availability" in the section and booking card.
  - **Responsive:** 390×844 and 360×800 (single column, booking card below profile info, full-width button, availability after booking card, no overflow, breadcrumb in viewport, long content), 768×1024 (single column, no overflow), 1024×800 and 1280×900 (two columns, sticky booking card), real 4.6/12 reviews render for a rated doctor.
  - **Refresh:** reloading a profile URL re-fetches and renders the profile.
- **Could not be tested against the real production database/API from this environment:** verification used a temporary mock implementing the verified API contracts; the real backend test suite covers the same endpoints. No E2E suite exists in the repository, so the browser harness was temporary and is not committed.

> **Part 05B update:** the patient-booking behavior described in the Part 04C checks above has been superseded by the implemented booking flow. `BookingCard` now sends guests to `/login?next=%2Fpatient%2Fbook-appointment%2F<id>` and sends signed-in patients directly to `/patient/book-appointment/<id>` instead of showing a notice; non-patient handling is unchanged. Profile loading, availability display and non-patient behavior remain as documented here. The updated guest/patient navigation and the full booking flow are verified in [`docs/appointment-booking.md`](appointment-booking.md) Section 12.

---

## 11. Remaining dependencies

- **Appointment booking page and flow:** implemented in Part 05B at `/patient/book-appointment/[doctorId]` under the patient `RoleGuard`; see [`docs/appointment-booking.md`](appointment-booking.md). The patient "My Appointments" and appointment details/cancellation pages were added in Part 05C (see [`patient-appointments.md`](patient-appointments.md)); remaining booking-related gaps (no phone number on `User`, no payment processing, partial availability sweep cap) are listed in [`appointment-booking.md`](appointment-booking.md).
- **Payments:** not part of this stage.
- **More than 50 availability slots:** the public slots endpoint caps `limit` at 50, so the page shows the next 50 and a count of the remainder. Loading additional pages (page/date filter) is a future enhancement; the backend supports `page` and `date` parameters.
- **Specialties:** doctor `specialization` is free text; there is no dedicated specialty details endpoint to link to from the profile.
- **Session persistence:** as with the rest of the client, the auth session is memory-only until the backend adds refresh/HttpOnly-cookie support.
