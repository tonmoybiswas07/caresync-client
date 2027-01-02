# CareSync Doctor Directory (`/doctors`)

Part 04B — public doctor listing and search. The directory lives at `/doctors` inside the existing `(public)` route group (`src/app/(public)/doctors/page.tsx`), is publicly accessible without any route guard, and renders with the shared `PublicNavbar` and `PublicFooter` from `src/app/(public)/layout.tsx`.

The route is a statically prerendered **Server Component shell** (page header + metadata) with one **Client Component island** that owns all search, filter, sort and pagination state:

| Piece | File | Why |
| --- | --- | --- |
| Route shell | `src/app/(public)/doctors/page.tsx` | Static metadata, `PageHeader`, `Suspense` boundary + `DoctorDirectorySkeleton` fallback |
| Directory island | `src/components/doctors/doctor-directory.tsx` | Reads the URL with `useSearchParams()`, syncs controls back to the URL, fetches results and filter options |
| Filter form | `src/components/doctors/doctor-filters.tsx` | Draft filter values, client-side range validation, async option feedback, Apply / Clear |
| URL contract helpers | `src/lib/doctor-search.ts` | Single source of truth for parsing/serializing `/doctors` query params (also used by the homepage) |
| Loading placeholders | `src/components/doctors/doctor-card-skeleton.tsx` | `DoctorResultsSkeleton` (in-grid) and `DoctorDirectorySkeleton` (Suspense fallback) |

Reused design-system pieces: `DoctorCard` + `DoctorCardActions` (shared with the homepage), `EmptyState`, `ErrorState`, `PaginationControls`, `PageHeader`, `ResponsiveContainer`, `Badge`, `Button`, `Input`, `Label`, and the `useAsyncResource` hook.

No backend change was made for this stage.

---

## 1. Page composition

1. **Page header** (`PageHeader` inside a bordered card-coloured band): eyebrow **"Doctor directory"**, `h1` **"Find a doctor who fits your needs"**, description *"Search verified CareSync specialists by name, specialty or clinic, and narrow results by consultation fee, experience, rating and availability."*
2. **Search bar** — `role="search"` form (`aria-label="Search doctors"`, `noValidate`):
   - Labelled input (`Search doctors`, `id="doctor-search-input"`, `name="search"`, `type="search"`) with a decorative search icon, placeholder "Doctor name, title or specialty", and hint *"Search by doctor name, professional title or specialty. Results update as you type."*
   - **Search** submit button (`type="submit"`) and **Clear search** button.
   - Submitting trims the input, caps it at 100 characters and pushes `/doctors?…&search=…` (page reset to 1, filters/sort preserved).
   - Typing updates the URL quietly after a **400 ms** debounce (`replaceState`), so the back button is not flooded with one entry per keystroke; explicit Search / filters / sort / pagination use `pushState`.
   - **Clear search** clears only the search term (URL `search` removed, page reset, all other params kept); it is disabled when the input is empty and no `search` param is active.
3. **Filter panel** (`aside aria-label="Doctor filters"`, see Section 3) — a 280 px left sidebar on desktop and a collapsible disclosure below `lg`.
4. **Results region** (`<section id="doctor-results">`, `tabIndex={-1}`, `aria-busy` while loading):
   - `h2` **"Doctors"** + polite `role="status"` result summary (`15 doctors found`, `2 doctors found for “neurologist”`, `No doctors found`, `Loading doctors…`, `Results unavailable`).
   - **Sort by** select (`id="doctor-sort-select"`) exposing every ordering the backend accepts:

     | Value | Label | `sortBy` | `order` |
     | --- | --- | --- | --- |
     | `rating:desc` (default) | Highest rated | `rating` | `desc` |
     | `rating:asc` | Lowest rated | `rating` | `asc` |
     | `experience:desc` | Most experienced | `experience` | `desc` |
     | `experience:asc` | Least experienced | `experience` | `asc` |
     | `fee:asc` | Fee: low to high | `fee` | `asc` |
     | `fee:desc` | Fee: high to low | `fee` | `desc` |
     | `name:asc` | Name: A to Z | `name` | `asc` |
     | `name:desc` | Name: Z to A | `name` | `desc` |

   - **Active filter chips** (`role="group" aria-label="Active filters"`) for `search`, `specialization`, `clinicId`, fee range, experience range, `minRating` and `available`, each with `aria-label="Remove filter: <label>"` plus a **Clear all** button. Removing a chip drops that criterion (a fee or experience chip removes both bounds of its range), keeps everything else and resets the page to 1. **Clear all** resets search + filters + sort + page to `/doctors`.
   - **Results** — responsive `DoctorCard` grid or the matching loading / empty / error state (Section 5).
   - **Pagination** — `PaginationControls` with `Showing X–Y of Z`, Previous / Next and numbered page buttons; rendered only when there are doctors to show.

---

## 2. URL contract and search state

All directory state lives in the URL and uses the exact query parameter names accepted by `GET /api/v1/doctors` (`server/src/modules/doctor/doctor.validation.ts`). Links are shareable, refresh-safe, work with browser back/forward, and the homepage's search form / specialty cards / CTAs link here with the same helpers.

| URL param | Control | Accepted values | Normalization / canonicalization |
| --- | --- | --- | --- |
| `search` | Search input | Free text, trimmed, max 100 chars | Empty omitted; longer values truncated to 100 |
| `specialization` | Specialty select / homepage specialty cards | Free text, trimmed, max 120 chars | Case-insensitive backend match to the doctor's specialization; empty omitted |
| `clinicId` | Clinic select | 24-character hex ObjectId | Non-ObjectId values are dropped (never sent to the API) |
| `minFee`, `maxFee` | Consultation fee inputs | Non-negative decimals (0–…) | Invalid values dropped; if `minFee > maxFee` both bounds are dropped; empty omitted |
| `minExperience`, `maxExperience` | Experience inputs | Non-negative decimals, 0–80 | Invalid or out-of-range values dropped; reversed pair dropped |
| `minRating` | Minimum rating select | Number > 0 and ≤ 5 (`3`, `4`, `4.5`) | Invalid, out-of-range or `0` dropped |
| `available` | Availability select | `true` or `false` | Anything else dropped |
| `sortBy` | Sort select | `rating`, `experience`, `fee`, `name` | Invalid/missing → `rating` |
| `order` | Sort select | `asc`, `desc` | Invalid/missing → backend default for the field (`fee`/`name` → `asc`; `rating`/`experience` → `desc`) |
| `page` | Pagination | Positive integer ≥ 1 | Invalid → `1`; `page=1` is omitted from generated URLs |

- **Fixed page size:** `DOCTORS_PAGE_SIZE = 9` is always sent to the API as `limit=9`; `limit` is not part of the URL contract and users cannot change it.
- **Canonical URLs:** default sort (`sortBy=rating&order=desc`) and page 1 are never written, so the default directory URL is plain `/doctors`. Any non-default sort writes both `sortBy` and `order`. Unknown params are ignored.
- **Malformed URLs never reach the API:** every value is validated by `parseDoctorsSearchParams` before it becomes the API query, and `listPublicDoctors` clamps/drops out-of-range values as a second line of defence, so a hand-edited URL cannot trigger a backend `400`.
- **No history rewrite on load:** a hand-edited URL with redundant defaults (for example `/doctors?sortBy=rating&order=desc&page=1`) parses to the same canonical query and produces the same API request; the address bar is only rewritten by subsequent in-page navigation (search, filters, sort, pagination, chips, Clear).
- **Default API request:** with no params the directory calls `GET /api/v1/doctors?sortBy=rating&order=desc&page=1&limit=9`. With filters it sends only the active ones, for example `?specialization=Cardiology&available=true&sortBy=rating&order=desc&page=1&limit=9`.
- **Homepage handoff:** the homepage search, specialty cards and CTAs all navigate to URLs built by `buildDoctorsHref` (`/doctors`, `/doctors?search=…`, `/doctors?specialization=…`, or both), so a homepage search lands on a working pre-filtered directory.

### `src/lib/doctor-search.ts`

| Export | Purpose |
| --- | --- |
| `DOCTOR_QUERY_PARAMS`, `DOCTOR_SEARCH_LIMITS` | Parameter names and backend limits (search 100, specialization 120, experience 80 years, rating 5) |
| `DEFAULT_DOCTOR_SORT`, `DEFAULT_DOCTOR_ORDER`, `DEFAULT_DOCTORS_PAGE`, `DOCTORS_PAGE_SIZE`, `DOCTOR_SEARCH_DEBOUNCE_MS` | Defaults (`rating`, `desc`, `1`, `9`, `400` ms) |
| `getDefaultOrderForSort(sortBy)` | Backend default order for a sort field |
| `buildDoctorsHref(criteria)` | Serializes normalized criteria to a canonical `/doctors` URL (trims/caps text, validates `clinicId`, drops invalid/reversed ranges, omits defaults). Used by the homepage, specialty cards, chips, filters, sort and pagination |
| `parseDoctorsSearchParams(params)` | Parses `URLSearchParams` into `DoctorsListingQuery`; invalid values and reversed ranges are dropped and defaults filled in |
| `hasActiveDoctorFilters`, `countActiveDoctorFilters` | Whether / how many filter groups (specialty, clinic, fee, experience, rating, availability) are active — used for the mobile "N active" badge and Clear button state |
| `hasDoctorSearchCriteria` | True when a search term or any filter is active (drives the empty-state copy) |
| `getDoctorFilterValues` | Extracts only the filter fields from a normalized query |
| `buildDoctorProfileHref(doctorId)` | Builds `/doctors/<encoded id>` — the shared profile/booking target |

> **Fixed during Part 04B verification:** `parseDoctorsSearchParams` used to spread `feeRange` / `experienceRange` (whose keys were `min` / `max`), which silently dropped `minFee`, `maxFee`, `minExperience` and `maxExperience` on direct loads, URL updates and back/forward navigation and bypassed the reversed-range sanitizing. The parser now maps them to the real `minFee` / `maxFee` / `minExperience` / `maxExperience` keys, and the full filter set round-trips through the URL.

---

## 3. Filter panel (`DoctorFilters`)

A native, labelled form (`aria-label="Filter doctors"`, `noValidate`) with an `h2` **"Filters"** and an `N active` badge when filters are applied. It is keyed by the normalized filter query (`JSON.stringify(getDoctorFilterValues(query))`), so external URL changes (back/forward, chip removal, Clear all) reset the draft without effects.

| Field | Control (`name`) | Options / input | Notes |
| --- | --- | --- | --- |
| Specialty | Select (`specialization`) | "All specialties" + active department names from `GET /api/v1/departments?page=1&limit=100` | Duplicate names are collapsed; if the URL names a specialty that is not in the list, an extra option keeps the current value visible |
| Clinic | Select (`clinicId`) | "All clinics" + active clinics from `GET /api/v1/clinics?page=1&limit=100`, labelled `Name — City` (or `Name`) | Same current-value fallback as specialty |
| Availability | Select (`available`) | Any availability · Available now (`true`) · Currently unavailable (`false`) | Directly mirrors backend `available` |
| Consultation fee (BDT) | Number inputs (`minFee`, `maxFee`) | Non-negative decimals, placeholders `e.g. 500` / `e.g. 1500` | Invalid values → *"Enter consultation fees as non-negative numbers."*; min > max → *"Minimum fee cannot be greater than maximum fee."* |
| Experience (years) | Number inputs (`minExperience`, `maxExperience`) | Non-negative values 0–80, placeholders `e.g. 5` / `e.g. 20` | Out of 0–80 or invalid → *"Enter experience between 0 and 80 years."*; min > max → *"Minimum experience cannot be greater than maximum experience."* |
| Minimum rating | Select (`minRating`) | Any rating · 3.0 & above · 4.0 & above · 4.5 & above | Only `> 0` ratings are sent |

- **Validation:** range errors render as inline `role="alert"` messages, set `aria-invalid` and `aria-describedby` on the affected inputs, and move focus to the first invalid field. The listing is not updated until the form is valid.
- **Apply filters** (submit): validates, updates the URL with `pushState` (page reset to 1, current search + sort preserved) and on mobile/tablet collapses the filter panel.
- **Clear filters** (button): disabled when the directory is already at its default state; otherwise resets search + filters + sort + page to `/doctors`. On mobile/tablet it also collapses the panel.
- **Async option feedback:** each option source has its own loading / error / empty state:
  - Loading: *"Loading specialties…"* / *"Loading clinics…"*; the select is disabled while loading.
  - Empty: *"No specialties listed yet."* / *"No clinics listed yet."* (selects stay usable with their "All …" option).
  - Error: an inline `role="alert"` with the visitor-friendly message plus a **Try again** button that reloads only that option list. A failed option request never blocks the doctor listing or the other filter.
- **Mobile disclosure:** below `lg` (1024 px) the panel sits behind a full-width **Filters** toggle (`aria-expanded`, `aria-controls="doctor-filters-panel"`, optional `N active` badge). Applying filters or clearing while the panel is open collapses it and returns focus to the toggle (`filtersToggleRef`). On desktop the panel is always visible and `filtersOpen` stays `false`, so focus is never moved to the hidden toggle.

---

## 4. API integration

| Purpose | Service | Endpoint & query | Auth |
| --- | --- | --- | --- |
| Doctor results | `listPublicDoctors` (`src/services/doctor.service.ts`) | `GET /api/v1/doctors` with only the active normalized params + `sortBy`, `order`, `page`, `limit=9` | `skipAuth: true` |
| Specialty options | `listDepartments` (`src/services/department.service.ts`) | `GET /api/v1/departments?page=1&limit=100` | `skipAuth: true` |
| Clinic options | `listPublicClinics` (`src/services/clinic.service.ts`) | `GET /api/v1/clinics?page=1&limit=100` | `skipAuth: true` |

- All requests go through the shared Axios client (`apiRequest`) and inherit the base URL, timeout, envelope validation and normalized `ApiError` handling.
- `skipAuth: true` means no `Authorization` header is sent and a `401` can never end a signed-in visitor's session. Public browsing stays public whether or not the visitor is signed in.
- **No automatic retries.** Each resource has an explicit **Try again** action.
- **Stale-response protection:** the doctors loader is wrapped in `useAsyncResource(loader, { resetKey: queryKey })`, where `queryKey` is the canonical `/doctors` URL of the normalized query. When the key changes, the hook immediately reports `loading` (the grid is replaced by the skeleton in the same render), aborts the previous `AbortController`, and ignores any earlier response via a request-id guard. A slow older response can never overwrite newer results. Option loaders use the same hook without a reset key (they load once and can be retried individually).
- Types: `PublicDoctorSummary` / `PublicDoctorListResponse` (`src/types/doctor.ts`), `ClinicListResponse` (`src/types/clinic.ts`), `DepartmentListResponse`.

---

## 5. Loading, empty and error states

| Situation | What the visitor sees |
| --- | --- |
| Route shell hydrating (Suspense fallback) | `DoctorDirectorySkeleton`: `role="status"`, `aria-busy="true"`, sr-only "Loading doctor directory", skeleton search bar, sidebar and grid; no layout jump when the real controls mount |
| Results request in flight (first load, search, filter, sort, page change, retry) | Results region `aria-busy="true"`, summary **"Loading doctors…"**, 9 `DoctorCardSkeleton` placeholders in a `role="status" aria-busy="true"` wrapper with sr-only "Loading doctors"; previous cards are not left visible |
| Request fails (server 5xx, unexpected payload, network/timeout) | `ErrorState` (`role="alert"`) title **"We couldn't load doctors"**, a safe message from `useAsyncResource` (`network`/`timeout` → *"We couldn't reach CareSync. Check your internet connection and try again."*; `server` → *"CareSync is having trouble loading this right now. Please try again in a moment."*; otherwise the generic fallback) and a **Try again** button. Summary reads "Results unavailable". Raw backend messages, status codes, stack traces and endpoints are never rendered. The query stays in the URL so retry repeats the same search |
| Zero doctors in the database and no search/filters | `EmptyState` title **"No doctors listed yet"**, description *"Approved doctors will appear here as soon as their profiles are verified and active on CareSync."*, no actions, no chips, no pagination |
| Zero results for a search or filters | `EmptyState` title **"No doctors match your search"**, description *"Try a different doctor name or specialty, or remove a filter to widen your results."*, with **Clear search** (when a search term is active) and **Clear filters** (when any non-search criterion is active) actions |
| Page beyond the last page (empty results but `totalResults > 0`, e.g. `?page=5` with 2 pages) | `EmptyState` title **"No doctors on this page"**, *"There are only 2 pages of results for the current search."* / *"There is only 1 page…"*, and **Go to page N**. Moving to that page keeps all other params; when N is 1 the `page` param is dropped (canonical URL) |
| Results available | `ul#doctor-list` grid of `DoctorCard`s + `PaginationControls` summary (`Showing 1–9 of 15`) and, when there is more than one page, pagination controls |

- **Filter option states are independent of results:** specialty/clinic loading, empty and error feedback live inside the filter panel (Section 3); the doctor listing still loads, and vice versa.
- **Pagination:** page changes push `?page=N` (omitted for page 1) while preserving search, filters and sort. After a page change, focus moves to `#doctor-results` (`tabIndex={-1}`) and the region is scrolled into view (respecting `prefers-reduced-motion`). Result count, chip list and pagination summary are derived from the live API response (`totalResults`, `totalPages`, `currentPage`, `limit`).
- **Pagination layout:** numbered buttons + Previous/Next text from `sm`; below `sm` the numbered buttons are hidden and a compact `current / total` indicator is shown between the Previous/Next icon buttons. With only one page, `PaginationControls` renders the summary only; with zero results nothing is rendered.

---

## 6. Accessibility

- One `h1` on the page; `h2` for Filters and Doctors; `h3` inside each `DoctorCard`; `header`/`main`/`footer` landmarks come from the public layout, with a labelled `aside` for filters and labelled `role="search"` forms.
- All controls have visible labels (`Label` + `htmlFor`), fieldsets/legends group the fee and experience ranges, and errors are linked with `aria-invalid` + `aria-describedby`.
- Result summary and skeleton announcements use polite `role="status"` regions; errors use `role="alert"`.
- Active chips are buttons with descriptive `aria-label`s (`Remove filter: Specialty: Cardiology`); the **Clear all** button is a plain text action.
- The mobile **Filters** toggle exposes `aria-expanded` and `aria-controls`; applying or clearing while it is open returns focus to the toggle.
- Visible `focus-visible` rings (design-system ring tokens) on the search input/buttons, filter selects and inputs, chips, Clear all, sort select, card links and pagination buttons. Skip link, sticky-header scroll offsets (`scroll-mt-24`) and reduced-motion handling follow the existing public layout.
- Doctor cards are links with explicit `aria-label`s: `View profile: <name>`, `Book appointment with <name>`.

---

## 7. Responsive behavior

Verified at 390×844, 360×800, 768×1024 and 1280×900 with no horizontal overflow:

| Area | Mobile (< 640) | Tablet (640–1023) | Desktop (≥ 1024) |
| --- | --- | --- | --- |
| Layout | Single column: search, filters toggle/panel, results | Single column container; 2-column card grid | 280 px filter sidebar + results column (`lg:grid-cols-[280px_minmax(0,1fr)]`) |
| Search bar | Full-width input; Search + Clear search stacked full-width | Input grows, buttons inline | Input on the left, buttons inline on the right |
| Filter panel | Collapsed behind full-width **Filters** toggle; expands inline | Collapsed behind toggle; full-width panel | Always visible sidebar; toggle hidden |
| Card grid | 1 column | 2 columns | 2 columns |
| Pagination | Previous/Next icon buttons + `current / total`; numbered buttons hidden | Numbered pages + Previous/Next | Numbered pages + Previous/Next |

---

## 8. Navigation, homepage integration and auth

- **Homepage search** (`components/home/doctor-search.tsx`) submits to `/doctors?search=…&specialization=…` via `buildDoctorsHref`, so the directory opens already filtered, with the term echoed in the search field, the specialty selected and both criteria shown as chips.
- **Specialty cards** link to `/doctors?specialization=<department name>`; the **Find Doctors**, **View All Doctors** and appointment CTA buttons link to `/doctors`. All of them resolve to the real listing now (the Part 04A 404 placeholder no longer applies).
- **Shared card contract:** the homepage's featured doctors and the `/doctors` grid both use `DoctorCard` with `DoctorCardActions`. Both **View Profile** and **Book Appointment** target `/doctors/<doctor id>` (`buildDoctorProfileHref`), with the same accessible labels on both surfaces.
- **Public access:** `/doctors` has no `RoleGuard`. Viewing and searching works for guests and signed-in users alike.
- **Signed-in visitors:** the listing is a normal client-side route, so navigating `dashboard → /doctors`, `/doctors → /` (logo), homepage search while signed in, or the signed-in navbar **Book Appointment → `/doctors`** keeps the in-memory session alive (the account menu stays in the header). All directory API calls use `skipAuth: true`, so no `Authorization` header is sent and public requests never trigger session-expiry handling.
- **Profile / booking entry:** `/doctors/<id>` opens the public doctor profile page (Part 04C — see [`doctor-details.md`](doctor-details.md)), where the booking card applies the existing auth provider, safe `next` login redirect, and role checks. Since Part 05B, **Book Appointment** on the profile routes signed-in patients to the booking page (`/patient/book-appointment/<id>`) and guests to login with that booking page as `next` (see [`appointment-booking.md`](appointment-booking.md)).

---

## 9. Known dependencies and limitations

- **Appointment booking:** the public profile at `/doctors/[id]` is implemented (Part 04C — see [`doctor-details.md`](doctor-details.md)), and the patient booking page at `/patient/book-appointment/[doctorId]` is implemented in Part 05B (see [`appointment-booking.md`](appointment-booking.md)). **View Profile** and **Book Appointment** on doctor cards open the profile, which loads the doctor and published availability; actual slot selection and `POST /api/v1/appointments` happen only on the booking page, never from the directory cards.
- **Navbar and dashboard booking links:** the signed-in navbar **Book Appointment** link and the patient dashboard's booking CTAs intentionally open the directory (`/doctors`) so the patient chooses a doctor first; guests clicking the navbar link are sent to `/register` (existing Part 04A behavior).
- **Specialties come from departments:** the specialty filter lists active department names from `GET /api/v1/departments`; doctor `specialization` is free text on the backend, so filtering by department name depends on consistent naming in doctor records. A URL naming an unknown specialty is still sent to the backend and simply returns no matches.
- **Option list size:** filter options request the backend maximum of 100 departments / clinics in one page (`limit=100`); there is no option search/pagination in the filter panel. The backend has no dedicated `/specialties` endpoint.
- **Scroll position on search/filter changes:** focus returns to the results region only after pagination actions; search/filter/sort updates leave the viewport where it is.
- **No E2E suite in the repository:** verification was performed with a temporary browser harness (outside the repo) against the production build and the real API.

---

## 10. Files

| File | Status | Role |
| --- | --- | --- |
| `src/app/(public)/doctors/page.tsx` | New | Static route shell, metadata, `Suspense` + skeleton fallback |
| `src/components/doctors/doctor-directory.tsx` | New | URL-driven directory island (search, chips, sort, states, pagination, focus handling) |
| `src/components/doctors/doctor-filters.tsx` | New | Filter form with native selects/inputs, validation and per-filter async option states |
| `src/components/doctors/index.ts` | New | Barrel for the directory, filters and skeletons |
| `src/lib/doctor-search.ts` | Modified | Maps parsed fee/experience ranges to `minFee` / `maxFee` / `minExperience` / `maxExperience` (previously dropped); all other helpers unchanged |
| `docs/doctors.md` | New | This document |
| `docs/homepage.md`, `README.md`, root `README.md` | Modified | Reflect the implemented `/doctors` directory and link to the doctor details page (Part 04C) |

Existing files reused without modification: `components/doctors/doctor-card-skeleton.tsx`, `components/healthcare/doctor-card.tsx`, `components/healthcare/doctor-card-actions.tsx`, `components/shared/pagination-controls.tsx`, `hooks/use-async-resource.ts`, `services/doctor.service.ts`, `services/clinic.service.ts`, `services/department.service.ts`, `types/doctor.ts`, `types/clinic.ts`.

---

## 11. Verification summary (Part 04B)

- `npm run typecheck`, `npm run lint`, `npm run build` — clean. `/doctors` is statically prerendered (`○ /doctors`) and served with HTTP 200 by `next start`.
- Browser verification (headless Chrome via CDP, production build on `:3000`, real backend on `:5001`, dedicated disposable verification databases — the real `caresync` database was not touched; the disposable databases were dropped afterwards):
  - **Core URL / filter / sort / pagination behaviour:** 66/66 — default listing (15 doctors, 2 pages, 9 cards), canonical default URL, search submit/clear, debounced typing, every supported filter, combined filters, reversed/invalid range handling, all 8 sort orders, pagination preserving params, chips and Clear all/clear filters semantics, back/forward, direct loads, out-of-range page recovery, focus management, public API request shape.
  - **States and resilience:** 26/26 — loading skeleton and `aria-busy`, out-of-order response protection (newest results stay, stale older response cannot overwrite), HTTP 500 with friendly copy + Try again, network failure with connection-specific copy + Try again, out-of-range pages, specialty/clinic option failures with independent per-filter retry, no raw error leakage, no uncaught errors.
  - **Homepage / auth integration:** 23/23 — homepage specialty cards and CTAs, homepage search (term, specialty, combined, whitespace-only), shared `DoctorCardActions` contract, View Profile / Book Appointment → `/doctors/<id>` (now served by the Part 04C profile page) with no faked booking API calls, signed-in session preserved across dashboard → `/doctors` → homepage → homepage search → `/doctors` and signed-in navbar Book Appointment, public API calls unauthenticated while signed in.
  - **Responsive and keyboard access:** 37/37 — mobile 390 and narrow 360 (single column, full-width search, collapsed filter disclosure, open/apply/clear focus return, compact pagination, no overflow), tablet 768 (2-column grid, full-width panel, numbered pagination), desktop 1280 (280 px sidebar + 2-column grid, panel stays visible without stealing focus), visible keyboard focus indicators on controls, chips and pagination.
  - **Empty database:** 15/15 — zero-doctor state (*"No doctors listed yet"*, no actions/chips/pagination, disabled Clear buttons), empty department/clinic option feedback, filtered empty state (*"No doctors match your search"* with both chips and Clear search / Clear filters actions), clear-search-keeps-filters and clear-filters-resets-all behaviour, search on an empty DB, mobile collapsed/open empty panel with no overflow.

**Total: 167/167 browser checks passed.** The browser harness lives in a temporary directory; the repository contains no E2E suite.
