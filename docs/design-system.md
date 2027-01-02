# CareSync Design System

The CareSync client uses a small, healthcare-focused design system built on **Tailwind CSS v4**, **shadcn/ui (Base UI primitives)**, **Lucide React**, and typed React components. This document is the reference for tokens, typography, component structure, usage patterns, responsive rules, and navigation configuration.

- **Token source of truth:** `src/app/globals.css`
- **Typography scale:** `src/constants/typography.ts`
- **Routes & navigation:** `src/constants/routes.ts`, `src/constants/navigation.ts`
- **Backend enum display metadata:** `src/constants/appointment.ts`
- **Dev-only visual preview:** `/design-system` (returns `404` in production builds)

> The UI layer is presentation only. It never fetches data, never fakes authentication, and never contains mock patient, doctor, or appointment records. Authorization is always enforced by the CareSync API.

---

## 1. Color tokens

Palette tokens are CSS variables on `:root` and are exposed to Tailwind through `@theme inline`, so utilities such as `bg-primary-strong`, `text-muted-foreground`, or `ring-ring` are generated automatically.

### 1.1 Base palette

| Token | CSS variable | Value | Tailwind examples | Typical use |
| --- | --- | --- | --- | --- |
| Primary | `--primary` | `#0D9488` | `bg-primary`, `text-primary`, `border-primary/25` | Brand accent, icons, focus ring, decorative fills |
| Primary strong | `--primary-strong` | `#0F766E` | `bg-primary-strong`, `text-primary-strong` | Solid buttons, links, small text, active indicators |
| Primary stronger | `--primary-stronger` | `#115E59` | `hover:bg-primary-stronger` | Hover/active state for solid primary surfaces |
| Secondary | `--secondary` | `#2563EB` | `bg-secondary`, `text-secondary` | Info accents, secondary solid buttons |
| Secondary strong | `--secondary-strong` | `#1D4ED8` | `hover:bg-secondary-strong` | Hover/active state for secondary buttons |
| Background | `--background` | `#F8FAFC` | `bg-background` | Page canvas |
| Foreground | `--foreground` | `#0F172A` | `text-foreground` | Primary text and dark fills |
| Surface | `--surface` | `#FFFFFF` | `bg-surface` | Same value as `--card` / `--popover` |
| Card / Popover | `--card`, `--popover` | `#FFFFFF` | `bg-card`, `bg-popover` | Cards, sheets, dialogs, menus |
| Success | `--success` | `#16A34A` | `bg-success` | Completed, paid, available indicators |
| Success strong | `--success-strong` | `#15803D` | `text-success-strong` | Small text/icons on subtle success surfaces |
| Warning | `--warning` | `#D97706` | `bg-warning` | Pending indicators, rating stars |
| Warning strong | `--warning-strong` | `#B45309` | `text-warning-strong` | Small text/icons on subtle warning surfaces |
| Destructive | `--destructive` | `#DC2626` | `bg-destructive` | Errors, cancelled status, destructive actions |
| Destructive strong | `--destructive-strong` | `#B91C1C` | `hover:bg-destructive-strong`, `text-destructive-strong` | Hover state for destructive buttons and destructive text on subtle/hover surfaces |
| Muted foreground | `--muted-foreground` | `#64748B` | `text-muted-foreground` | Supporting text, captions, placeholders |
| Muted surface | `--muted` | `#F1F5F9` | `bg-muted` | Subtle section backgrounds, hover fills |
| Accent | `--accent` | `#F0FDFA` | `bg-accent` | Selected menu/tab accents |
| Border | `--border` | `#E2E8F0` | `border-border`, `ring-border` | Dividers, card rings, layout borders |
| Input | `--input` | `#64748B` | `border-input` | Form control boundaries (meets 3:1 non-text contrast on white) |
| Ring | `--ring` | `#0D9488` | `ring-ring`, `focus-visible:ring-ring` | Focus outlines |

### 1.2 Subtle surfaces

Each status color has a soft background and a darker foreground for text on that background. These power `StatusBadge`, `Alert`, icon tiles, and selected navigation items.

| Token pair | Background | Foreground | Tailwind utilities |
| --- | --- | --- | --- |
| Primary subtle | `#F0FDFA` | `#115E59` | `bg-primary-subtle`, `text-primary-subtle-foreground` |
| Secondary subtle | `#EFF6FF` | `#1E40AF` | `bg-secondary-subtle`, `text-secondary-subtle-foreground` |
| Success subtle | `#F0FDF4` | `#166534` | `bg-success-subtle`, `text-success-subtle-foreground` |
| Warning subtle | `#FFFBEB` | `#92400E` | `bg-warning-subtle`, `text-warning-subtle-foreground` |
| Destructive subtle | `#FEF2F2` | `#991B1B` | `bg-destructive-subtle`, `text-destructive-subtle-foreground` |
| Neutral subtle | `#F1F5F9` | `#334155` | `bg-neutral-subtle`, `text-neutral-subtle-foreground` |

### 1.3 Contrast rationale

The brief's base primary `#0D9488` reaches only **3.74:1** against white, which is below WCAG AA for normal text. To keep the palette while staying accessible:

- Text-bearing and solid-fill surfaces use `primary-strong` (`#0F766E`, **5.47:1** on white) or `primary-stronger`.
- `primary` itself is reserved for icons, rings, borders, large graphics, and decorative accents.
- Input borders use `--input` (`#64748B`, **4.76:1** on white) instead of the lighter `--border`, satisfying the 3:1 non-text contrast requirement.
- Subtle status surfaces pair a light background with a dark foreground from the same hue family.

### 1.4 Theme scope

Only the light theme ships today. The `.dark` variable block was intentionally omitted; `@custom-variant dark (&:is(.dark *))` is kept so generated shadcn classes with `dark:` prefixes remain inert.

---

## 2. Typography

No external fonts are fetched at build or runtime (this keeps production builds deterministic and avoids network dependencies). The `@theme` block defines:

- `--font-sans` / `--font-heading`: `"Inter", "Inter Variable"` when installed locally, then `ui-sans-serif`, `system-ui`, `-apple-system`, `"Segoe UI"`, Roboto, `"Helvetica Neue"`, Arial, `"Noto Sans"`, `sans-serif`.
- `--font-mono`: platform monospace stack for ids, endpoints, and code.

Global base styles set `font-sans` on `html`, `font-heading` on headings, antialiased text, and balanced heading wrapping.

Reusable class strings live in `src/constants/typography.ts` as `TYPOGRAPHY`:

| Key | Role | Classes (summary) |
| --- | --- | --- |
| `pageTitle` | One `h1` per page | `font-heading text-2xl font-bold tracking-tight sm:text-3xl` |
| `pageDescription` | Lead sentence under a page title | `max-w-2xl text-base leading-7 text-muted-foreground` |
| `sectionTitle` | Section `h2` | `font-heading text-lg font-semibold tracking-tight sm:text-xl` |
| `sectionDescription` | Supporting sentence under a section heading | `max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base` |
| `cardTitle` | Card and compact panel titles (`h3`) | `font-heading text-base font-semibold tracking-tight` |
| `body` | Default reading copy | `text-sm leading-6 sm:text-base sm:leading-7` |
| `supporting` | Secondary text, hints | `text-sm leading-6 text-muted-foreground` |
| `caption` | Metadata, small labels | `text-xs leading-5 text-muted-foreground` |
| `eyebrow` | Uppercase accent above headings | `text-xs font-semibold tracking-wider text-primary-strong uppercase` |
| `label` | Form labels | `text-sm leading-none font-medium` |
| `error` | Validation messages | `text-sm leading-5 font-medium text-destructive` |

Use the constants directly, for example:

```tsx
import { TYPOGRAPHY } from "@/constants/typography";

<p className={TYPOGRAPHY.supporting}>Supporting copy</p>;
```

---

## 3. Shape, elevation, spacing, states

- **Radius:** `--radius: 0.75rem` with Tailwind v4 scale: `rounded-sm` 6px, `rounded-md` 9px, `rounded-lg` 12px (default for controls/buttons), `rounded-xl` 16px (cards/dialogs), `rounded-2xl` 20px, `rounded-3xl` 24px. Pills use `rounded-full`.
- **Shadows:** `shadow-xs` (controls), `shadow-card` (cards), `shadow-card-hover` (interactive cards), `shadow-elevated` (menus/select popovers), `shadow-overlay` (dialogs/sheets). No colored glow shadows.
- **Spacing:** Tailwind's 4px base unit. Page gutters come from `ResponsiveContainer` (`px-4 sm:px-6 lg:px-8`); sections use `space-y-6`–`space-y-12` and vertical padding `py-10`–`py-20`. Cards default to 20px padding (`--card-spacing`), compact cards to 16px.
- **Focus:** `outline-none` plus `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background` (or `ring-offset-card` inside white surfaces). Inputs use a 3px `ring-ring/20` halo with a `border-ring` boundary.
- **Hover:** solid buttons darken to `-stronger`/`-strong`; outline and ghost controls use `bg-muted`; cards use `shadow-card-hover` and `hover:ring-primary/40`.
- **Disabled:** `disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50` for buttons; inputs use `disabled:bg-muted disabled:opacity-60`.
- **Loading:** `aria-busy` plus a `LoadingSpinner`; buttons keep their width stable and show `loadingText`.
- **Motion:** transitions are limited to color/shadow/opacity feedback and sheet/dialog fades. A global `prefers-reduced-motion` rule collapses durations, and Framer Motion runs under `MotionConfig reducedMotion="user"`. The only decorative background is the subtle `bg-dot-grid` utility used behind the hero.

---

## 4. Component structure

```text
src/
├── app/
│   ├── globals.css                     # Tokens, typography stacks, shadows, base styles
│   ├── (public)/
│   │   ├── layout.tsx                  # PublicNavbar + main + PublicFooter
│   │   ├── page.tsx                    # Temporary setup/status landing page
│   │   └── design-system/              # Dev-only component preview (404 in production)
│   ├── (auth)/                         # Sign-in and patient registration (shared layout, brand panel, forms)
│   ├── (patient|operator|admin)/       # RoleGuard + DashboardLayout; patient dashboard (/patient/dashboard) + operator/admin placeholder pages
│   └── unauthorized/                   # Standalone access-denied page (/unauthorized) + panel
├── components/
│   ├── ui/                             # shadcn/ui primitives (Base UI based)
│   ├── layout/                         # PublicNavbar, PublicFooter
│   ├── auth/                           # ProtectedRoute, RoleGuard, AuthLoading, LogoutButton
│   ├── dashboard/                      # DashboardSidebar, DashboardHeader, DashboardAccount, DashboardLayout, …
│   ├── shared/                         # Logo, PageHeader, SectionHeading, StatusBadge, …
│   ├── feedback/                       # LoadingSpinner, LoadingSkeleton, EmptyState, ErrorState
│   ├── healthcare/                     # DoctorCard, AppointmentCard, DashboardStatCard, …
│   └── forms/                          # FormInput, FormPasswordInput, FormSelect, FormTextarea, SubmitButton
├── constants/                          # routes, navigation, typography, roles, appointment metadata
├── types/                              # ui.ts, appointment.ts, doctor.ts, api.ts, auth.ts
└── lib/
    ├── format.ts                       # formatCurrency, formatDate, formatTime, formatTimeRange, getInitials, humanizeEnum
    └── utils.ts                        # cn()
```

Barrel exports exist for `components/feedback`, `components/healthcare`, `components/forms`, and `components/dashboard` (`index.ts`).

### 4.1 shadcn/ui primitives (`src/components/ui`)

Installed/configured: Button, Input, Label, Textarea, Select, Checkbox, Radio Group, Card, Badge, Avatar, Dialog, Alert Dialog, Dropdown Menu, Sheet, Tabs, Table, Pagination, Skeleton, Separator, Tooltip, Alert. `sonner` is also present for toasts. The `base-nova` style uses `@base-ui/react` primitives (not Radix).

Design-system customizations:

- **Button** — variants `default`, `secondary`, `outline`, `ghost`, `destructive`, `destructive-outline`, `link`; sizes `xs`, `sm`, `default`, `lg`, `icon`, `icon-sm`, `icon-lg`. Default solid uses `bg-primary-strong`.
- **Input / Textarea / Select trigger** — 10px height, white background, `border-input`, destructive invalid ring, muted disabled state.
- **Card** — `rounded-xl bg-card shadow-card ring-1 ring-border`, 20px padding (16px for `size="sm"`), muted footer strip.
- **Alert** — variants `default`, `info`, `success`, `warning`, `destructive` matching the subtle token pairs.
- **Overlays** (Dialog, Alert Dialog, Sheet, Dropdown Menu, Select) — solid `bg-card`/`bg-popover`, `border` rings, `shadow-elevated`/`shadow-overlay`, 50% slate overlay without blur, consistent title typography.
- **Tabs, Table, Checkbox, Radio Group, Avatar, Badge** — adjusted to semantic tokens and 40–44px touch-friendly controls.

### 4.2 Shared components (`src/components/shared`)

| Component | Props (summary) | Notes |
| --- | --- | --- |
| `Logo` | `className?`, `showWordmark?` | Links to `/`; primary-strong brand tile. |
| `ResponsiveContainer` | `size?: "narrow" \| "default" \| "wide" \| "full"`, div props | `max-w-3xl / 6xl / 7xl / none`, gutters `px-4 sm:px-6 lg:px-8`. |
| `PageHeader` | `title`, `description?`, `eyebrow?`, `actions?`, `breadcrumbs?`, `className?` | Renders `header`, optional breadcrumbs, single `h1`, description and actions. |
| `SectionHeading` | `title`, `description?`, `eyebrow?`, `actions?`, `as?: "h2" \| "h3"`, `id?` | Section heading block with optional actions. |
| `FormField` | `id`, `label`, `error?`, `description?`, `required?`, `optional?`, `children: ReactNode \| ((controlProps) => ReactNode)` | Wires `htmlFor`, `aria-invalid`, `aria-describedby`, `aria-required`, required `*` + screen-reader text, error with `role="alert"`. |
| `StatusBadge` | `tone?: StatusTone` (`primary`, `info`, `success`, `warning`, `danger`, `neutral`), `icon?`, `dot?`, `children` | Semantic status pill. |
| `SearchInput` | controlled `value`, `onChange`, `onSubmit?`, `label?`, `hideLabel?`, `placeholder?`, `disabled?`, `id?` | Accessible search form with clear button. |
| `PaginationControls` | `page`, `totalPages`, `onPageChange`, `totalItems?`, `pageSize?`, `disabled?` | Clamps out-of-range pages, exposes `aria-current="page"`, collapses to `page / total` on mobile. Also exports `getPaginationItems`. |
| `ConfirmDialog` | controlled `open`, `onOpenChange`, `title`, `description`, `onConfirm`, `confirmLabel?`, `cancelLabel?`, `tone?: "default" \| "destructive"`, `isLoading?`, `trigger?` | Built on Alert Dialog. Closes only after `onConfirm` resolves; shows pending spinner and blocks dismissal while busy. Replaces `window.confirm()`. |
| `ApiStatusCard` | `className?` | Existing on-demand `GET /health` probe using the shared API client. |
| `PortalPlaceholder` | `role: UserRole` | Honest workspace placeholder used by the unimplemented operator/admin workspaces (`/operator`, `/admin`); the patient workspace renders the real dashboard at `/patient/dashboard`, booking at `/patient/book-appointment/[doctorId]`, and appointments at `/patient/appointments` and `/patient/appointments/[id]`. |

### 4.3 Feedback components (`src/components/feedback`)

| Component | Props (summary) | Notes |
| --- | --- | --- |
| `LoadingSpinner` | `label?` (default `"Loading"`, pass `""` inside busy buttons), `size?: "sm" \| "md" \| "lg"` | Animated `LoaderCircle` plus optional `role="status"` text. |
| `LoadingSkeleton` | `variant?: "text" \| "card" \| "list" \| "stat" \| "form"`, `count?` (1–6), `label?`, `className?` | One polite status wrapper around decorative `Skeleton` shapes. |
| `EmptyState` | `title`, `description?`, `icon?`, `action?`, `className?` | Centered empty state with icon tile and optional action. |
| `ErrorState` | `title?`, `description?`, `icon?`, `action?`, `className?` | `role="alert"` error block with optional recovery action. |

### 4.4 Healthcare components (`src/components/healthcare`)

All are presentational, typed, fetch nothing, and fall back gracefully on missing optional values.

| Component | Props (summary) | Missing-value behavior |
| --- | --- | --- |
| `DoctorAvatar` | `name`, `src?`, `size?: "sm" \| "md" \| "lg" \| "xl"`, `available?`, `className?` | Falls back to initials, then a person icon; availability dot optional. Decorative (`aria-hidden`). |
| `DoctorRating` | `rating?`, `totalReviews?`, `size?: "sm" \| "md"`, `starsOnly?` | Partial star fill via overlay; shows "No reviews yet" when rating is missing/zero or reviews are zero. Accessible `role="img"` label. |
| `SpecializationBadge` | `specialization?`, `className?` | Falls back to "General specialist". |
| `ConsultationFee` | `amount?`, `currency?` (default `BDT`), `size?: "sm" \| "md" \| "lg"`, `showLabel?` | Invalid/missing amount shows "Fee not listed". |
| `AppointmentStatusBadge` | `status: AppointmentStatus`, `className?` | Maps backend `APPOINTMENT_STATUSES` to tone, label, and icon. |
| `PaymentStatusBadge` | `status: AppointmentPaymentStatus`, `className?` | Maps backend `APPOINTMENT_PAYMENT_STATUSES`. |
| `DoctorCard` | `doctor: DoctorCardDoctor` (`PublicDoctorSummary` is assignable), `href?`, `actions?`, `currency?`, `className?` | Hides missing title/bio/experience/clinic; rating, specialization, and fee use their fallbacks. |
| `AppointmentCard` | `appointment: AppointmentSummary`, `perspective?: "patient" \| "operator" \| "admin"`, `actions?`, `showId?`, `currency?`, `className?` | Doctor/patient name, date, time, clinic, payment, and reason each degrade to sensible fallbacks or are omitted. |
| `DashboardStatCard` | `label`, `value`, `icon?`, `description?`, `trend?: { label, direction: "up" \| "down" \| "flat", positive? }`, `tone?`, `href?`, `className?` | Empty value renders an em dash; tone controls the icon tile color. |

Backend enums are mirrored in `src/types/appointment.ts` from `server/src/modules/appointment/appointment.schema.ts`; display metadata lives in `src/constants/appointment.ts`. When the backend enum changes, update both files.

### 4.5 Form foundation (`src/components/forms`)

Built on React Hook Form + Zod (`@hookform/resolvers/zod`) and `FormField`.

| Component | Purpose |
| --- | --- |
| `FormInput<TFieldValues>` | Text, email, number, etc. — wraps `Input` with `useController`, generated id, ARIA wiring, and error message. `className` styles the input, `fieldClassName` the wrapper. |
| `FormPasswordInput<TFieldValues>` | Password field with a keyboard-accessible show/hide button (`aria-pressed`, `aria-controls`, "Show password"/"Hide password"). |
| `FormSelect<TFieldValues>` | Base UI `Select` with `options: readonly { value, label, disabled? }[]`. `""` is treated as unselected so required validation works; `items` lets `SelectValue` display the label. |
| `FormTextarea<TFieldValues>` | Multiline input with optional indicator, description, and error. |
| `SubmitButton` | `Button` with `loading?`, `loadingText?`; disables itself, sets `aria-busy`, and shows an inline spinner. |

Schemas stay outside the components so the same field wrappers serve auth, profiles, availability, and other future forms. Auth rules live in `src/schemas/auth.ts` and drive the `/login` and `/register` forms.

---

## 5. Usage examples

### Button and Card

```tsx
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

<Button variant="outline" size="sm">Cancel</Button>
<Button>Save changes</Button>

<Card>
  <CardHeader>
    <CardTitle>Upcoming appointments</CardTitle>
  </CardHeader>
  <CardContent>…</CardContent>
</Card>
```

### Page header and section

```tsx
import { PageHeader } from "@/components/shared/page-header";
import { SectionHeading } from "@/components/shared/section-heading";

<PageHeader
  eyebrow="Patient workspace"
  title="Find a doctor"
  description="Search verified specialists by specialty, clinic, and availability."
  actions={<Button>Book appointment</Button>}
/>;

<SectionHeading id="results" title="Results" description="Showing verified specialists." />;
```

### DoctorCard

```tsx
import Link from "next/link";
import { DoctorCard } from "@/components/healthcare";
import { buttonVariants } from "@/components/ui/button";
import type { PublicDoctorSummary } from "@/types/doctor";

export function DoctorResult({ doctor }: { doctor: PublicDoctorSummary }) {
  return (
    <DoctorCard
      doctor={doctor}
      href={`/doctors/${doctor.id}`}
      actions={
        <Link href={`/doctors/${doctor.id}`} className={buttonVariants({ size: "sm", variant: "outline" })}>
          View profile
        </Link>
      }
    />
  );
}
```

`DoctorCard` never fetches; pass real data from a Server Component, route handler, or future service hook.

### AppointmentCard

```tsx
import { AppointmentCard } from "@/components/healthcare";
import type { AppointmentSummary } from "@/types/appointment";

<AppointmentCard
  appointment={appointment}
  perspective="patient"
  showId
  actions={<Button size="sm" variant="outline">View details</Button>}
/>;
```

### Status badges

```tsx
import { AppointmentStatusBadge } from "@/components/healthcare";
import { StatusBadge } from "@/components/shared/status-badge";

<AppointmentStatusBadge status="confirmed" />
<StatusBadge tone="warning" dot>Pending review</StatusBadge>
```

### React Hook Form + Zod form

```tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormInput, FormSelect, SubmitButton } from "@/components/forms";

const schema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Enter a valid email address." })),
  topic: z.string().min(1, { error: "Select a topic." }),
});

type Values = z.infer<typeof schema>;

export function ExampleForm() {
  const { control, handleSubmit, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", topic: "" },
    mode: "onTouched",
  });

  return (
    <form onSubmit={handleSubmit(async (values) => console.log(values))} noValidate className="space-y-5">
      <FormInput control={control} name="email" type="email" label="Email address" required />
      <FormSelect
        control={control}
        name="topic"
        label="Topic"
        required
        options={[
          { value: "general", label: "General question" },
          { value: "billing", label: "Billing" },
        ]}
      />
      <SubmitButton loading={formState.isSubmitting} loadingText="Sending…">
        Submit
      </SubmitButton>
    </form>
  );
}
```

### ConfirmDialog

```tsx
"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export function CancelAppointmentButton({ onCancel }: { onCancel: () => Promise<void> }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Cancel appointment
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        tone="destructive"
        title="Cancel this appointment?"
        description="The slot will be released and the doctor will be notified."
        confirmLabel="Cancel appointment"
        cancelLabel="Keep appointment"
        onConfirm={onCancel}
      />
    </>
  );
}
```

### PaginationControls and SearchInput

```tsx
"use client";

import { useState } from "react";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { SearchInput } from "@/components/shared/search-input";

export function ResultsToolbar({ totalItems, onSearch }: { totalItems: number; onSearch: (value: string) => void }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  return (
    <>
      <SearchInput value={query} onChange={setQuery} onSubmit={onSearch} placeholder="Search doctors…" />
      <PaginationControls page={page} totalPages={Math.ceil(totalItems / 10)} totalItems={totalItems} pageSize={10} onPageChange={setPage} />
    </>
  );
}
```

### DashboardLayout

```tsx
// src/app/(patient)/layout.tsx
import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth";
import { DashboardLayout } from "@/components/dashboard";

const PATIENT_ROLES = ["patient"] as const;

export default function PatientAreaLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={PATIENT_ROLES}>
      <DashboardLayout role="patient">{children}</DashboardLayout>
    </RoleGuard>
  );
}
```

`RoleGuard` composes `ProtectedRoute` (authentication gate) with a runtime role check: guests are redirected to `/login?next=…`, authenticated users with a different role go to `/unauthorized`, and protected chrome never renders before the check passes. The operator and admin layouts follow the same pattern with `["operator"]` and `["admin"]`. See [`authentication.md`](authentication.md) Section 8 for the full guard/redirect architecture.

The header account summary and sign-out control are built into the dashboard chrome via `DashboardAccount`, which reads the real `useAuth()` user and renders `LogoutButton`. Pages can still pass `breadcrumbs`, `actions`, and an optional fallback `user` summary:

```tsx
<DashboardLayout
  role="patient"
  breadcrumbs={[{ label: "Patient dashboard", href: ROUTES.patient.home }, { label: "Appointments" }]}
  actions={<Button size="sm">Book appointment</Button>}
>
  {children}
</DashboardLayout>
```

`DashboardLayout` itself stays presentational; session handling lives in `AuthProvider`, the guards, and `LogoutButton`. When no real user exists and `user` is omitted, no placeholder account is rendered. Guard components are exported from `src/components/auth` (`AuthLoading`, `ProtectedRoute`, `RoleGuard`, `LogoutButton`).

---

## 6. Navigation

### 6.1 Routes

All paths live in `src/constants/routes.ts` (`ROUTES`):

| Area | Paths |
| --- | --- |
| Public | `/`, `/doctors`, `/departments`, `/design-system` (dev only) |
| Auth | `/login`, `/register` |
| Access denied | `/unauthorized` (standalone, public, `noindex`) |
| Patient | `/patient/dashboard` (canonical home; `/patient` 307-redirects there), `/patient/appointments`, `/patient/prescriptions`, `/patient/notifications`, `/patient/profile`, `/patient/payments` |
| Operator | `/operator`, `/operator/profile`, `/operator/availability`, `/operator/appointments`, `/operator/prescriptions`, `/operator/notifications` |
| Admin | `/admin`, `/admin/users`, `/admin/operators`, `/admin/doctors`, `/admin/departments`, `/admin/clinics`, `/admin/appointments`, `/admin/payments`, `/admin/notifications` |

Implemented pages today: `/`, `/doctors`, `/doctors/[id]`, `/design-system` (development only), `/login`, `/register`, `/unauthorized`, the patient dashboard (`/patient/dashboard`), the patient booking flow (`/patient/book-appointment/[doctorId]`), patient "My Appointments" (`/patient/appointments`), appointment details/cancellation (`/patient/appointments/[id]`), and the protected operator/admin workspace roots (`/operator`, `/admin`). `next.config.ts` serves **307 redirects**: `/patient` → `/patient/dashboard`, `/operator/dashboard` → `/operator`, and `/admin/dashboard` → `/admin`. Other workspace paths listed above are defined future destinations: they currently return the styled 404 (they are not yet under the guarded workspace layouts) and are intentionally not linked as working features — the patient dashboard renders its unmatched sidebar items (My Profile, Payments) and Quick Action (My Profile) as disabled "Coming soon" controls.

### 6.2 Configuration (`src/constants/navigation.ts`)

- `PUBLIC_NAV_ITEMS`: Home (`/`), Find Doctors (`/doctors`), Departments (`/departments`)
- `AUTH_NAV_ITEMS`: Login (`/login`), Register (`/register`)
- `FOOTER_QUICK_LINKS`: Home, Find Doctors, Departments
- `FOOTER_PATIENT_LINKS`: Patient dashboard, Appointments, Prescriptions, Notifications
- `DASHBOARD_NAVIGATION[role]`:

| Role | Items (in order) |
| --- | --- |
| `patient` | Dashboard (`/patient/dashboard`), Find Doctors (`/doctors`), My Appointments (`/patient/appointments`, a real link since Part 05C and also active for `/patient/appointments/[id]`), My Profile, Payments — the last two carry `comingSoon: true` and render as disabled non-link items with an `aria-disabled="true"` attribute and "Soon" pill until those pages exist. The patient sidebar and mobile sheet also render a Logout control (`LogoutButton`). |
| `operator` | Dashboard, Doctor Profile, Availability, Appointments, Prescriptions, Notifications |
| `admin` | Dashboard, Users, Operators, Doctors, Departments, Clinics, Appointments, Payments, Notifications |

Active matching uses `isNavItemActive(pathname, item)`: items marked `exact` (workspace dashboards and `Home`) match only their own path; other items also match nested child routes (`/patient/appointments/123` highlights "Appointments"). Active links receive `aria-current="page"` and a visible indicator (soft primary background, left bar in the desktop sidebar, dot in mobile sheets and the navbar underline).

To add a navigation destination: add the path to `ROUTES`, then add an item with a Lucide icon to the relevant array in `src/constants/navigation.ts`. No component edits are needed.

### 6.3 Public chrome

- `PublicNavbar` (`src/components/layout/public-navbar.tsx`, client): sticky header with logo, desktop nav (`md` and up), Login (ghost) and Register (primary) buttons, and a mobile Sheet menu below `md`. Rendered by `src/app/(public)/layout.tsx`; the root 404 uses it too.
- `PublicFooter` (`src/components/layout/public-footer.tsx`, server): brand description, Quick links, Patient resources, a Contact block that states official channels will be published before launch (no invented details or social accounts), and a static copyright line.

### 6.4 Dashboard chrome

- `DashboardSidebar`: desktop sidebar from `lg` (1024px), 256–288px wide, role label, nav list, access-control note, and "Back to public site".
- `MobileDashboardNavigation`: left-side Sheet menu below `lg`, opened by a menu button in the header; closes when a link is selected.
- `DashboardHeader`: sticky top bar with mobile menu trigger, breadcrumbs (from `sm`; workspace name on phones), optional page actions, and `DashboardAccount` (real `useAuth()` user avatar/name/email + `LogoutButton`).
- `Breadcrumbs`: `items: { label, href? }[]`, semantic `<nav aria-label="Breadcrumb">` with `aria-current="page"` on the last item.
- `DashboardLayout`: composes sidebar, header, and a `<main id="main-content">` wrapped in `ResponsiveContainer`.
- `AuthLoading`: full-page branding + spinner + status text used by the guards while a session or role is being checked.
- `/unauthorized`: standalone branded access-denied page (header, card, footer) with an `h1` "Access denied", role-aware explanation, "Back to dashboard", and "Go home". It works at mobile and desktop widths without horizontal overflow.

The role layouts are wrapped in `RoleGuard` (`ProtectedRoute` + runtime role check): unauthenticated visitors are redirected to `/login` with a validated `next` return path, and authenticated users with the wrong role are redirected to `/unauthorized`. These guards are UX/navigation controls only; API enforcement remains on the server. The dashboard chrome itself is presentational, aside from `DashboardAccount`/`LogoutButton`, which consume `useAuth()`.

---

## 7. Responsive breakpoints and layout rules

| Viewport | Width | Behavior |
| --- | --- | --- |
| Mobile | 375px | Single-column layouts, `px-4` gutters, full-width buttons/forms, public nav inside Sheet, dashboard nav inside left Sheet, pagination shows `page / total` and Previous/Next icon buttons, cards stack. |
| Tablet | 768px (`md`) | Public desktop nav appears; two-column card grids; dashboard sidebar still hidden until `lg`, menu button remains; breadcrumbs appear in dashboard header from `sm` (640px). |
| Small desktop | 1024px (`lg`) | Dashboard sidebar appears; content gets `px-8` gutters; three-column grids on the landing page. |
| Desktop | 1280px+ (`xl`) | Sidebar widens to 288px, stat cards show four per row, containers cap at `max-w-7xl` (`wide`). |

Guidelines:

- Use `ResponsiveContainer` for page gutters; do not add manual horizontal padding to match it.
- Prefer `min-w-0` and `truncate`/`line-clamp-*` on flexible text inside flex/grid items to prevent horizontal overflow.
- Buttons and inputs are at least 36–40px tall (`sm` 36px, default 40px, `lg` 44px) for touch targets.
- Avoid fixed widths on cards and forms; use `w-full` with grid/flex constraints.
- Headless checks at 375, 768, and 1440 verify `scrollWidth === clientWidth` on the preview, home, placeholder workspaces, and 404 pages; the patient dashboard was checked for no horizontal overflow at 390px and 1280px (see [`patient-dashboard.md`](patient-dashboard.md)); the patient appointments listing, details page, and cancellation dialog were checked for no horizontal overflow at 390px and 1280px (see [`patient-appointments.md`](patient-appointments.md)).

---

## 8. Accessibility checklist

- One `h1` per page (`PageHeader`), headings in order via `SectionHeading as="h2" | "h3"`.
- Skip link (`Skip to main content`) is the first focusable element; each layout provides `<main id="main-content">`.
- Landmarks: `header`, `nav aria-label`, `main`, `footer`. Dashboard sheets and dialogs expose titles/descriptions to assistive tech.
- Active nav links use `aria-current="page"`.
- Form controls: `FormField` / form wrappers connect label, description (`aria-describedby`), error (`role="alert"`), required state (`aria-required` + visible `*` with screen-reader text), and invalid state (`aria-invalid`).
- Icon-only buttons carry `aria-label`; decorative icons are `aria-hidden="true"`.
- Focus is always visible and never removed without a replacement ring.
- Color is never the only signal: statuses pair color with an icon or dot and a text label.

---

## 9. Development preview

Route: **`/design-system`** (development only)

- `src/app/(public)/design-system/page.tsx` calls `notFound()` when `process.env.NODE_ENV === "production"`, so production builds return `404` (verified with `next start`).
- Metadata sets `robots: { index: false, follow: false }`.
- The page shows color tokens, the typography scale, buttons, badges, status pills, alerts, loading states, healthcare components, navigation configuration, and interactive form/dialog/sheet/menu/pagination examples.
- Content uses obvious placeholder labels ("Doctor name", "Metric label", "Sample action") and no real or fake business records. The form demo validates locally with a preview-only Zod schema and never calls the API.
- The landing page shows a link to this preview only when `NODE_ENV !== "production"`.

Preview internals: `design-system-preview.tsx` (server-rendered sections), `interactive-preview.tsx` (tabs, controls, overlays), and `form-preview.tsx` (RHF + Zod demo).

---

## 10. Verification commands

Run from `client/`:

```bash
npm run typecheck   # next typegen && tsc --noEmit
npm run lint        # eslint
npm run build       # production build (verifies /design-system is statically resolved to 404)
```
