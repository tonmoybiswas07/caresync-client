# CareSync Public Homepage (`/`)

Part 04A — public landing page. The homepage lives at `/` inside the existing `(public)` route group (`src/app/(public)/page.tsx`), is publicly accessible, and renders with the shared `PublicNavbar` and `PublicFooter` from `src/app/(public)/layout.tsx`.

The page is a statically prerendered Server Component shell (`○ /`) with three Client Component islands:

| Island | Why it is a Client Component |
| --- | --- |
| `DoctorSearch` (`components/home/doctor-search.tsx`) | Controlled form, router navigation, `<datalist>` suggestions |
| `SpecialtySection` (`components/home/specialty-section.tsx`) | Loads `GET /api/v1/departments` after the shell renders |
| `FeaturedDoctorsSection` (`components/home/featured-doctors-section.tsx`) | Loads `GET /api/v1/doctors` after the shell renders |

Everything else — hero, how-it-works, benefits, CTA — is a Server Component. No API calls happen during prerender/build; the two data sections start in a loading state and fetch on mount.

---

## 1. Page composition

`src/app/(public)/page.tsx` renders, in order:

1. `HeroSection`
2. `DoctorSearch`
3. `SpecialtySection` (`#specialties`)
4. `FeaturedDoctorsSection` (`#featured-doctors`)
5. `HowItWorksSection` (`#how-it-works`)
6. `BenefitsSection`
7. `AppointmentCta`

Barrel: `src/components/home/index.ts`.

### Hero (`hero-section.tsx`)

- **Heading (`h1`, `id="hero-heading"`):** "Find the Right Doctor, Anytime, Anywhere."
- **Description:** "Connect with trusted healthcare professionals and book appointments easily with CareSync."
- **Primary CTA "Find Doctors"** → `/doctors` (primary button, arrow icon).
- **Secondary CTA "How It Works"** → `/#how-it-works` via `SiteLink`, so it scrolls in-page on the homepage and navigates home from other public pages.
- **Visual:** `next/image` with a static import of `public/images/hero-consultation.webp` (`fill`, `priority`, `placeholder="blur"`, responsive `sizes`, alt text "A doctor explaining scan results to a patient during a consultation"). Two small floating cards are generic product highlights ("Easy appointment booking", "Verified specialists"); they are static copy, not live data, and contain no fabricated statistics.
- **Layout:** two-column on `lg` (1024px+) with the image on the right; stacked text-above-image below `lg`. CTAs stack below `sm` (640px) and sit inline from `sm`.
- **Backdrop:** soft teal/blue gradient with a dot-grid pattern. No continuous animations; only subtle hover/transition effects that respect `prefers-reduced-motion`.

### Doctor search (`doctor-search.tsx`)

- A labelled `role="search"` form (`aria-label="Find a doctor"`) with exactly two inputs that map to real backend query parameters of `GET /api/v1/doctors`:
  - **Doctor name** → `name="search"` (backend: matches doctor name, professional title, or specialization; max 100 chars).
  - **Specialty** → `name="specialization"` (case-insensitive specialization match; max 120 chars), with native `<datalist>` suggestions built from active departments (`GET /api/v1/departments?page=1&limit=100`). The `list` attribute and `<datalist>` are only rendered when suggestions loaded successfully, so the field always works as free text — even when the department request fails.
  - **Search** submit button.
- Submitting calls `buildDoctorsHref({ search, specialization })` (`src/lib/doctor-search.ts`): values are trimmed, capped to the backend limits, and empty values are omitted. The result is `/doctors` or `/doctors?search=…&specialization=…` — the same URL contract the `/doctors` listing page reads (see [`doctors.md`](doctors.md)).
- No invented filters (no location, fee, rating, availability, etc.).
- Navigation to `/doctors` is client-side: the listing opens with the term echoed in its search field and the specialty applied as a filter/chip, and a signed-in session is preserved. The homepage does not fetch or filter doctors itself.

### Specialties (`specialty-section.tsx`, `specialty-card.tsx`, `specialty-icon.tsx`)

- **Data source:** `listDepartments({ limit: 6 })` → `GET /api/v1/departments?page=1&limit=6`. The backend has no `/specialties` endpoint; admin-managed **departments** are the only public care catalog, so they are used as the specialty list. Nothing is hardcoded as a live record.
- **Card:** Lucide icon, department name, short description (trimmed; a neutral fallback sentence is used when the department has no description) and a **View doctors** link → `/doctors?specialization=<department name>` (built with `buildDoctorsHref`). The link is stretched over the card, so the whole card is one keyboard stop.
- **Icons:** `SpecialtyIcon` matches a department's optional `icon` label plus its `name` (case-insensitive) against ordered keyword rules, first match wins, `Stethoscope` fallback: cardio/heart → `HeartPulse`; derma/skin → `Sparkles`; neuro/brain/nerve → `Brain`; pediat/child/baby/neonat → `Baby`; ortho/bone/joint/spine → `Bone`; eye/ophthal/vision → `Eye`; ear/ENT/otolar/hearing/nose/throat → `Ear`; dental/dent/tooth/oral → `Smile`; gastro/digest/stomach/liver, pulmo/respir/lung/chest and endo/diabet/hormone/thyroid → `Activity`; immun/allerg/vaccin → `Syringe`; stethoscope/general/family/internal/primary → `Stethoscope`; pharma/medicine/drug → `Pill`; lab/patholog/diagnos → `Microscope`. The stethoscope rule is evaluated before the generic medicine/pharmacy rule so "General Medicine" keeps `Stethoscope`.
- **Section heading:** eyebrow "Medical specialties", title "Browse care by specialty", description "Explore active care areas at CareSync and jump straight to the doctors who practise in them.", plus a **Find Doctors** outline button → `/doctors`.
- **Grid:** 1 column → 2 (`sm`) → 3 (`lg`).

### Featured doctors (`featured-doctors-section.tsx`)

- **Data source:** `listPublicDoctors({ sortBy: "rating", order: "desc", limit: 6, page: 1 })` → `GET /api/v1/doctors?sortBy=rating&order=desc&page=1&limit=6`. Only approved, active doctors are returned by the backend. The homepage uses rating order without inventing any additional ranking claim.
- **Card:** reuses the design-system `DoctorCard` with real `PublicDoctorSummary` fields only: photo/initials avatar, name, professional title, specialization badge, qualifications line (now rendered by `DoctorCard`), years of experience, primary clinic (name/city), star rating + review count, availability badge, and consultation fee (`formatCurrency`, BDT).
- **Actions:** shared `DoctorCardActions` render **View Profile** and **Book Appointment**, both linking to `/doctors/<id>` (`buildDoctorProfileHref`) with the same labels used by the `/doctors` directory. There is no fake booking modal or invented slot; both links now open the public doctor profile page (`/doctors/[id]`, Part 04C — see [`doctor-details.md`](doctor-details.md)), whose booking card handles sign-in, role checks and the honest booking-not-yet-available notice.
- **Grid:** 1 column → 2 (`md`) → 3 (`xl`).
- **Section heading:** eyebrow "Featured doctors", title "Trusted specialists on CareSync", description "A selection of approved doctors from the CareSync directory, sorted by patient rating.", and a **View All Doctors** link → `/doctors`.

### How It Works (`how-it-works-section.tsx`)

Three consistent numbered cards (`ol`), each with a Lucide icon, step label and short description:

1. **Find a Doctor** (`Search`) — search by doctor name or specialty, then compare qualifications, experience, and consultation fees.
2. **Book an Appointment** (`CalendarCheck`) — choose an available consultation slot that suits your schedule and confirm the booking.
3. **Connect with Your Doctor** (`Video`) — meet your doctor at the scheduled time and keep track of prescriptions and follow-ups in the portal.

Grid: 1 column on mobile → 3 from `sm`.

### Why Choose CareSync (`benefits-section.tsx`)

Two-column intro with a 2×2 grid of benefit tiles (`#benefits-heading`), each with a Lucide icon:

- **Easy Appointment Booking** (`CalendarPlus`) — search for a doctor and book an available consultation slot in a few straightforward steps.
- **Convenient Healthcare Access** (`MonitorSmartphone`) — find specialists across care areas and connect with them from wherever you are.
- **Simple Booking Management** (`ClipboardList`) — keep upcoming appointments, prescriptions, and follow-ups organised in one patient portal.
- **Secure Account Access** (`LockKeyhole`) — "Your bookings and care details sit behind your own password-protected CareSync account."

The copy describes only platform capabilities; it makes no unsupported medical, diagnostic, or security-compliance claims.

### Appointment CTA (`appointment-cta.tsx`)

A teal-to-blue gradient panel (`primary-strong` → `secondary-strong`, white text) with the heading "Ready to Book Your Appointment?" (`h2`, `id="appointment-cta-heading"`), a short description, and a white **Find a Doctor** button → `/doctors`.

### Footer (`components/layout/public-footer.tsx`)

- Brand column: `Logo` and a short description ("Next-gen telehealth and specialist care booking platform. Find doctors, explore specialties, and book appointments in one place.").
- **Quick links:** Home (`/`), How It Works (`/#how-it-works`), Specialties (`/#specialties`), Find Doctors (`/doctors`).
- **Doctor discovery:** Find Doctors (`/doctors`), Browse Specialties (`/#specialties`), Featured Doctors (`/#featured-doctors`), How It Works (`/#how-it-works`).
- **Account:** Login (`/login`), Create Patient Account (`/register`), Patient Dashboard (`/patient/dashboard`; `ROUTES.patient.home`, moved from `/patient` in Part 05A — `/patient` now 307-redirects there).
- Bottom bar: "© {year} CareSync. All rights reserved." — the year comes from the cached async `getCopyrightYear()` (`"use cache"`), so no current year is frozen into the static shell at build time — plus the tagline "Specialist care, kept in sync."
- No invented contact details, email addresses, phone numbers, addresses, or social media links. Workspace roots only — no links to unimplemented child routes.

All footer links use `SiteLink`, so section links use native fragment navigation and the Home link returns to the top in place.

---

## 2. API integration

| Section | Service | Endpoint | Query | Auth |
| --- | --- | --- | --- | --- |
| Specialties | `listDepartments` (`services/department.service.ts`) | `GET /api/v1/departments` | `page=1&limit=6` | `skipAuth: true` |
| Search suggestions | `listDepartments` | `GET /api/v1/departments` | `page=1&limit=100` | `skipAuth: true` |
| Featured doctors | `listPublicDoctors` (`services/doctor.service.ts`) | `GET /api/v1/doctors` | `sortBy=rating&order=desc&page=1&limit=6` | `skipAuth: true` |

- Requests go through the single shared Axios client (`apiRequest`), so they inherit the base URL, timeout, envelope guards, and normalized `ApiError` handling. Public calls pass `skipAuth: true`, so no token is attached and a `401` never ends an existing session.
- There are **no automatic retries**; users retry explicitly per section.
- Types: `src/types/department.ts` (`Department`, `DepartmentListResponse`), `src/types/doctor.ts` (`PublicDoctorSummary` is the existing shared doctor card type).
- `listDepartments` clamps `limit` to the backend's 1–100 range; `listPublicDoctors` exposes `DOCTOR_SORT_FIELDS` (`rating`, `experience`, `fee`, `name`) and limits.

### Loading, empty, error and retry states

Both data sections use `useAsyncResource(loader)` (`src/hooks/use-async-resource.ts`) and keep independent state:

| State | Specialties | Featured doctors |
| --- | --- | --- |
| Loading | Wrapper with `role="status"`, `aria-busy="true"`, `aria-live="polite"`, sr-only label "Loading medical specialties", and 6 decorative skeleton cards (`LoadingSkeleton decorative`) | Same pattern, label "Loading featured doctors" |
| Error | `ErrorState` (`role="alert"`) title "We couldn't load medical specialties", friendly message, **Try again** button → `reload()` → skeleton → refetch | `ErrorState` title "We couldn't load featured doctors", **Try again** |
| Empty | `EmptyState` title "No specialties listed yet" with a link to search doctors | `EmptyState` title "No doctors listed yet" |
| Populated | Up to 6 `SpecialtyCard`s in the API order | Up to 6 `DoctorCard`s in the API order |

**Visitor-friendly error copy** (`getSectionErrorMessage` in `use-async-resource.ts`; low-level API text is never shown):

- `network` / `timeout` → "We couldn't reach CareSync. Check your internet connection and try again."
- `server` → "CareSync is having trouble loading this right now. Please try again in a moment."
- anything else → "Something went wrong while loading this section. Please try again."

If a request is aborted (unmount or a newer retry), the result is ignored and never shown as an error. While a section is loading, failing, or empty, the rest of the page (hero, search, how-it-works, benefits, CTA, footer) remains fully usable, and the search form keeps working even when both APIs are down.

---

## 3. Navigation behavior

Configuration lives in `src/constants/navigation.ts`; active-state logic in `isPublicNavItemActive(pathname, hash, item)`.

### Public navbar (`components/layout/public-navbar.tsx`)

- **Desktop (`lg` and up):**
  - Guest: Logo · Home · Find Doctors · Specialties · How It Works · Login (`/login`, ghost) · Book Appointment (`/register`, primary).
  - Signed in: Logo · Home · Find Doctors · Specialties · How It Works · Dashboard (`ROLE_META[role].homePath`; unknown role → `/unauthorized`) · Book Appointment (`/doctors`, primary) · account menu trigger (initials avatar, `aria-label="Account menu for <name>"`). Login is not shown.
- **Account dropdown** (Base UI Dropdown Menu, `role="menu"`): user name, email, role badge ("Patient" / "Operator" / "Admin"), then **Dashboard**, **Book Appointment**, and **Sign out**. Escape closes it and returns focus to the trigger; the trigger exposes `data-popup-open` / `aria-expanded`.
- **Mobile (below `lg`):** a right-hand Sheet opened by the menu button (`aria-label="Open navigation menu"`), with the same primary links (icon + description), a "CareSync site navigation and account links" label, and:
  - Guest: Login and Book Appointment buttons plus the note "Booking uses your CareSync patient account."
  - Signed in: account block (initials avatar, name, email, role badge), Dashboard and Book Appointment links, and a **Sign out** button.
  - Focus moves into the sheet on open, Escape closes it and restores focus to the trigger, and selecting any link closes the sheet.
- **Active states:**
  - Home is current on `/` unless a homepage section fragment (`#specialties`, `#how-it-works`) is active.
  - Specialties and How It Works are current only on `/` while their hash is in the URL.
  - Find Doctors uses path-prefix matching, so it is current on `/doctors` and on `/doctors/…` (including the implemented doctor details route and its styled not-found state).
  - Active links get `aria-current="page"` and a visible underline/background indicator.
- **Hydration-safe active state:** the shared 404 page is statically prerendered and does not know the requested pathname on the server. `useHydrated()` (`useSyncExternalStore`) defers pathname-based active states until after hydration, preventing hydration mismatches; hash-based states are read through `useHash()`, which subscribes to `hashchange`, `popstate`, and the custom `caresync:hashchange` event.

### Hash links and return-to-home (`components/shared/site-link.tsx`, `lib/home-navigation.ts`)

- `SiteLink` renders homepage section links (`/#specialties`, `/#how-it-works`, `#…`) as **native `<a>`** elements so the browser performs fragment navigation (URL update, `hashchange`, `scroll-margin-top` offset below the 64px sticky header). `next/link` only calls `pushState`, which fires no event and would leave the active nav item stale.
- Clicking the Home link/logo while already on `/` (with a section fragment or scrolled) calls `returnHomeFromCurrentPage`: it clears the fragment with `history.pushState`, dispatches `HASH_CHANGE_EVENT`, and smooth-scrolls to the top — no reload. On any other page the link navigates normally.
- Used by the navbar (desktop and mobile), `Logo`, `PublicFooter`, and the hero secondary CTA.

### Sign out (`hooks/use-sign-out.ts`)

`useSignOut()` is shared by `LogoutButton` (dashboard header) and the navbar account menu / mobile sheet:

1. Calls `useAuth().logout()` — best-effort `POST /api/v1/auth/logout` when a token exists, then always clears the in-memory token and auth state.
2. Replaces the history entry with `/login` (`router.replace`).
3. Shows the Sonner toast **"Signed out"** — "Your CareSync session has ended on this device."

Duplicate triggers are ignored while a sign-out is pending. Because the access token lives in memory only, a full page reload ends the session (documented in `docs/authentication.md`).

---

## 4. SEO and accessibility

- **Metadata** (`src/app/(public)/page.tsx`): absolute title `CareSync — Find the Right Doctor, Anytime, Anywhere`, a description covering doctor search by name or specialty, `alternates.canonical: "/"`, Open Graph (`website`, `en_US`, site name) and Twitter summary card. The root layout supplies the title template, description, metadata base, and viewport.
- **Structure:** one `h1` (hero), section `h2`s through `SectionHeading`, card headings `h3`; `header`, `nav aria-label`, `main#main-content`, `footer`; the skip link is the first focusable element.
- **Sections** are `<section aria-labelledby="…">` with `scroll-mt-20`.
- **Search form:** visible labels, `role="search"`, `aria-label`, search icon decorative, native `datalist` suggestions, keyboard-operable submit.
- **Loading states** announce one polite status per section instead of exposing dozens of decorative skeleton shapes.
- **Errors** are `role="alert"` cards with a single retry button; **empty** states are plain text with a clear next step.
- **Contrast and focus:** text/background pairs use the design-system `-strong` tokens; interactive elements keep visible focus rings (`focus-visible:ring-*`), and sheet/dropdown focus is managed by Base UI.
- **Motion:** no looping animations; the only movement is short hover/press/entrance transitions, disabled or reduced under `prefers-reduced-motion` (`MotionConfig reducedMotion="user"` plus Tailwind `motion-reduce` utilities).

---

## 5. Responsive behavior

Verified at 390×844, 768×1024, 1024×768 and 1280×900 with no horizontal overflow:

| Area | Mobile (390) | Tablet (768) | Laptop (1024) | Desktop (1280) |
| --- | --- | --- | --- | --- |
| Navbar | Logo + menu trigger; Sheet menu | Same | Full desktop nav | Full desktop nav |
| Hero | Stacked, CTAs stacked | Stacked, CTAs inline | Two columns, CTAs inline | Two columns |
| Search | Stacked fields + full-width button | One row (name, specialty, button) | One row | One row |
| Specialties grid | 1 | 2 | 3 | 3 |
| Featured doctors grid | 1 | 2 | 2 | 3 (`xl`) |
| How It Works | 1 | 3 | 3 | 3 |
| Benefits | 1 (tiles), intro stacked | 2 (tiles), intro stacked | 2 (tiles), 2-col intro | 2 (tiles), 2-col intro |
| Footer | 1 column | 2 columns | 4 columns | 4 columns |

---

## 6. Known dependencies and limitations

- **`/doctors` listing (Part 04B — implemented):** the route now exists (see [`doctors.md`](doctors.md)). Navbar links, hero CTA, search submissions, specialty "View doctors", the CTA and footer links all open the live directory; homepage search terms and specialty names are applied there server-side. Navigation is client-side and keeps the in-memory session alive for signed-in visitors (dashboard → `/doctors`, `/doctors` → homepage, homepage search while signed in, signed-in navbar Book Appointment → `/doctors`).
- **Appointment booking page:** the public doctor profile at `/doctors/[id]` is now implemented (Part 04C — see [`doctor-details.md`](doctor-details.md)), so **View Profile** and **Book Appointment** on featured doctors (and directory cards) open a real profile with published availability and auth-aware booking entry. Actual appointment creation and the patient booking page remain a later-stage dependency; no fake booking flow or booking API call is presented.
- **Specialties come from departments:** there is no `/specialties` or `/departments` page in this stage; `GET /departments` (limit 6 on the homepage, limit 100 for directory filter options) is the live catalog, and doctor `specialization` is free text, so filtering by a department name depends on consistent naming in doctor records.
- **Search suggestions:** the `<datalist>` is fetched once on mount alongside the specialty cards. Retrying a failed specialties section does not refetch the suggestion list; the field remains free-text and search still works.
- **`/departments` route:** the previously listed destination is not implemented and is not linked from the homepage navigation or footer.
- **Auth persistence:** the access token remains memory-only, so a **full page reload** (on any route, including `/doctors`) or a new tab still signs the visitor out. Client-side navigation between `/`, `/doctors` and the workspaces keeps the session.

---

## 7. Hero image credit

- File: `client/public/images/hero-consultation.webp` (1600×1067, ~142 KB), stored locally so the page never hotlinks at runtime.
- Source: [Unsplash photo `photo-1666214280557-f1b5022eb634`](https://images.unsplash.com/photo-1666214280557-f1b5022eb634) (doctor explaining scan results to a patient), used under the [Unsplash License](https://unsplash.com/license).

---

## 8. Verification summary (Part 04A)

- `npx tsc --noEmit`, `npm run lint`, `npm run build` — clean; `/` is statically prerendered (`○ /`).
- Browser (CDP, production build served with `next start`, real backend):
  - **Empty database:** 75/75 checks — shell sections, loading/empty/search/nav/footer behavior with zero live records.
  - **Seeded database:** 26/26 checks — live departments, doctors, icons, fees, links, search navigation and `<datalist>` suggestions.
  - **Network interruption:** 34/34 checks — held requests show accessible skeletons, release renders live cards, failed requests show visitor-friendly `role="alert"` cards with retry (per-section), search still works with APIs down, no raw error text, no console errors.
  - **Responsive / mobile menu:** 43/43 checks — the viewport matrix above, plus mobile sheet open/Escape/focus-return, hash navigation with sticky-header offset, return-home reset, and active states.
  - **Authentication-aware navigation:** 26/26 checks — signed-in desktop and mobile nav, account menu, Dashboard/Book Appointment destinations, sign-out (`POST /auth/logout`, redirect, toast, guest nav restored), and the documented `/doctors` placeholder behavior at the time of Part 04A.
- Automated browser scripts were run from a temporary harness outside the repository; the repo itself contains no E2E suite yet.
- **Part 04B update:** `/doctors` is now implemented (see [`doctors.md`](doctors.md)); the homepage placeholder limitation above no longer applies. Part 04B re-verified the homepage → directory handoff, shared card actions, and session preservation across `dashboard → /doctors → homepage → search` (23/23 integration checks).
- **Part 04C update:** `/doctors/[id]` is now implemented (see [`doctor-details.md`](doctor-details.md)); featured-doctor and directory card actions resolve to the real public profile instead of the styled 404. Only the appointment booking page/payment flow remains a dependency.
