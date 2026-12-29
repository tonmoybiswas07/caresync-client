import {
  CalendarCheck,
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  ShieldCheck,
  Stethoscope,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react";
import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/dashboard/breadcrumbs";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  LoadingSpinner,
} from "@/components/feedback";
import {
  AppointmentCard,
  AppointmentStatusBadge,
  ConsultationFee,
  DashboardStatCard,
  DoctorAvatar,
  DoctorCard,
  DoctorRating,
  PaymentStatusBadge,
  SpecializationBadge,
} from "@/components/healthcare";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SectionHeading } from "@/components/shared/section-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DASHBOARD_NAVIGATION } from "@/constants/navigation";
import { ROLE_META, USER_ROLES } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY, type TypographyKey } from "@/constants/typography";
import { cn } from "@/lib/utils";
import {
  APPOINTMENT_PAYMENT_STATUSES,
  APPOINTMENT_STATUSES,
  type AppointmentSummary,
} from "@/types/appointment";
import type { DoctorCardDoctor } from "@/components/healthcare";
import type { StatusTone } from "@/types/ui";
import { InteractivePreview } from "./interactive-preview";

/* -------------------------------------------------------------------------- */
/* Preview data (placeholder values only — not real records)                   */
/* -------------------------------------------------------------------------- */

const baseColorTokens = [
  { name: "Primary", variable: "--primary", hex: "#0D9488", swatch: "bg-primary", note: "Brand accent, icons, rings" },
  { name: "Primary strong", variable: "--primary-strong", hex: "#0F766E", swatch: "bg-primary-strong", note: "Solid buttons, links, small text" },
  { name: "Secondary", variable: "--secondary", hex: "#2563EB", swatch: "bg-secondary", note: "Info accents and specialization badges" },
  { name: "Background", variable: "--background", hex: "#F8FAFC", swatch: "bg-background", note: "Page canvas" },
  { name: "Foreground", variable: "--foreground", hex: "#0F172A", swatch: "bg-foreground", note: "Primary text" },
  { name: "Surface", variable: "--surface", hex: "#FFFFFF", swatch: "bg-surface", note: "Cards, sheets, popovers" },
  { name: "Success", variable: "--success", hex: "#16A34A", swatch: "bg-success", note: "Completed, paid, available" },
  { name: "Warning", variable: "--warning", hex: "#D97706", swatch: "bg-warning", note: "Pending states and ratings" },
  { name: "Destructive", variable: "--destructive", hex: "#DC2626", swatch: "bg-destructive", note: "Errors, cancellations, deletion" },
  { name: "Muted", variable: "--muted-foreground", hex: "#64748B", swatch: "bg-muted-foreground", note: "Supporting text and captions" },
  { name: "Border", variable: "--border", hex: "#E2E8F0", swatch: "bg-border", note: "Dividers and card rings" },
] as const;

const subtleColorTokens = [
  { name: "Primary subtle", swatch: "bg-primary-subtle", text: "text-primary-subtle-foreground", sample: "In progress" },
  { name: "Secondary subtle", swatch: "bg-secondary-subtle", text: "text-secondary-subtle-foreground", sample: "Confirmed" },
  { name: "Success subtle", swatch: "bg-success-subtle", text: "text-success-subtle-foreground", sample: "Completed" },
  { name: "Warning subtle", swatch: "bg-warning-subtle", text: "text-warning-subtle-foreground", sample: "Pending" },
  { name: "Destructive subtle", swatch: "bg-destructive-subtle", text: "text-destructive-subtle-foreground", sample: "Cancelled" },
  { name: "Neutral subtle", swatch: "bg-neutral-subtle", text: "text-neutral-subtle-foreground", sample: "Unpaid" },
] as const;

const typographySamples: ReadonlyArray<{
  key: TypographyKey;
  label: string;
  sample: string;
}> = [
  { key: "pageTitle", label: "Page title", sample: "Find the right specialist" },
  {
    key: "pageDescription",
    label: "Page description",
    sample: "Search verified specialists by specialty, clinic, and availability.",
  },
  { key: "sectionTitle", label: "Section heading", sample: "Upcoming appointments" },
  {
    key: "sectionDescription",
    label: "Section description",
    sample: "Review confirmed visits and prepare for your consultation.",
  },
  { key: "cardTitle", label: "Card title", sample: "Consultation details" },
  {
    key: "body",
    label: "Body text",
    sample: "Join the consultation from the appointment details at the scheduled time.",
  },
  {
    key: "supporting",
    label: "Supporting text",
    sample: "A confirmation is shared with the doctor and patient.",
  },
  { key: "caption", label: "Caption", sample: "Updated 5 minutes ago (sample caption)" },
  { key: "eyebrow", label: "Eyebrow", sample: "Patient workspace" },
  { key: "label", label: "Form label", sample: "Email address" },
  { key: "error", label: "Error message", sample: "Enter a valid email address." },
];

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;

const buttonVariantsToShow: ReadonlyArray<{
  label: string;
  variant: ButtonVariant;
}> = [
  { label: "Default", variant: "default" },
  { label: "Secondary", variant: "secondary" },
  { label: "Outline", variant: "outline" },
  { label: "Ghost", variant: "ghost" },
  { label: "Destructive", variant: "destructive" },
  { label: "Destructive outline", variant: "destructive-outline" },
  { label: "Link", variant: "link" },
];

const statusToneSamples: ReadonlyArray<{ tone: StatusTone; label: string }> = [
  { tone: "primary", label: "In progress" },
  { tone: "info", label: "Confirmed" },
  { tone: "success", label: "Completed" },
  { tone: "warning", label: "Pending" },
  { tone: "danger", label: "Cancelled" },
  { tone: "neutral", label: "Draft" },
];

const placeholderDoctor: DoctorCardDoctor = {
  id: "sample-doctor-id",
  name: "Doctor name",
  profileImage: null,
  professionalTitle: "Professional title",
  specialization: "Specialization",
  qualifications: ["Qualification"],
  experienceYears: 10,
  consultationFee: 500,
  bio: "Short professional biography placeholder text used to preview how a two-line summary wraps inside the card.",
  clinics: [{ name: "Clinic name", city: "City" }],
  averageRating: 4.5,
  totalReviews: 24,
  isAvailable: true,
};

const sparseDoctor: DoctorCardDoctor = {
  name: "Doctor name",
  isAvailable: false,
};

const placeholderPatientAppointment: AppointmentSummary = {
  id: "sample-appointment-id",
  appointmentDate: "2026-01-15T00:00:00.000Z",
  startTime: "10:30",
  endTime: "11:00",
  consultationMode: "online",
  consultationFee: 500,
  status: "confirmed",
  paymentStatus: "paid",
  doctorName: "Doctor name",
  doctorImage: null,
  specialization: "Specialization",
  clinicName: "Clinic name",
  reasonForVisit: "Reason for visit placeholder text used to preview the summary line.",
};

const placeholderOperatorAppointment: AppointmentSummary = {
  id: "sample-appointment-id",
  appointmentDate: "2026-01-15T00:00:00.000Z",
  startTime: "10:30",
  endTime: "11:00",
  consultationMode: "in_person",
  consultationFee: null,
  status: "pending",
  patientName: "Patient name",
  doctorName: "Doctor name",
};

/* -------------------------------------------------------------------------- */
/* Small layout helpers                                                        */
/* -------------------------------------------------------------------------- */

function PreviewSection({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-6">
      <SectionHeading id={id} eyebrow={eyebrow} title={title} description={description} />
      {children}
    </section>
  );
}

function PreviewBlock({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Preview page                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Static visual reference for the CareSync design system. Interactive examples
 * live in the `InteractivePreview` client component. Rendered in development
 * only — the page calls `notFound()` when `NODE_ENV === "production"`.
 */
export function DesignSystemPreview() {
  return (
    <ResponsiveContainer className="space-y-12 py-10 sm:py-14">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Development preview"
          title="CareSync design system"
          description="Tokens, typography, shadcn/ui primitives, shared components, healthcare cards, forms, and navigation patterns. Every value below is a placeholder used only to preview layout."
          actions={<Badge variant="secondary">Dev-only route</Badge>}
        />

        <Alert variant="info">
          <Info aria-hidden="true" />
          <AlertTitle>Not available in production</AlertTitle>
          <AlertDescription>
            This preview returns a 404 when built for production. It contains no real patient,
            doctor, or appointment records, and its interactive examples never call the CareSync
            API.
          </AlertDescription>
        </Alert>
      </div>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="colors"
        eyebrow="Foundations"
        title="Color tokens"
        description="Palette tokens are defined as CSS variables in src/app/globals.css and exposed to Tailwind v4 through @theme inline. Solid fills and small text use the -strong shades to keep WCAG AA contrast."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {baseColorTokens.map((token) => (
            <div
              key={token.variable}
              className="overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border"
            >
              <div className={cn("h-16 border-b border-border", token.swatch)} aria-hidden="true" />
              <div className="space-y-1 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{token.name}</p>
                  <code className="font-mono text-xs text-muted-foreground">{token.hex}</code>
                </div>
                <p className="font-mono text-xs text-muted-foreground">{token.variable}</p>
                <p className="text-xs leading-5 text-muted-foreground">{token.note}</p>
              </div>
            </div>
          ))}
        </div>

        <PreviewBlock label="Subtle surfaces (badges, alerts, status pills)">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subtleColorTokens.map((token) => (
              <div
                key={token.name}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-3 text-sm font-medium",
                  token.swatch,
                  token.text,
                )}
              >
                <span>{token.name}</span>
                <span className="text-xs opacity-80">{token.sample}</span>
              </div>
            ))}
          </div>
        </PreviewBlock>
      </PreviewSection>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="typography"
        eyebrow="Foundations"
        title="Typography"
        description="Shared class strings live in src/constants/typography.ts so headings, body copy, labels, and errors stay consistent. The stack uses Inter when installed locally, then native system fonts — no external font requests."
      >
        <Card>
          <CardContent className="divide-y divide-border">
            {typographySamples.map((sample) => (
              <div
                key={sample.key}
                className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[10rem_1fr] sm:items-baseline sm:gap-6"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">{sample.label}</p>
                  <code className="font-mono text-xs text-muted-foreground">
                    TYPOGRAPHY.{sample.key}
                  </code>
                </div>
                <p className={TYPOGRAPHY[sample.key]}>{sample.sample}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </PreviewSection>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="buttons"
        eyebrow="Components"
        title="Buttons, badges & statuses"
        description="Buttons communicate hierarchy through a small set of variants and sizes. Status pills map the backend appointment enums to semantic tones."
      >
        <Card>
          <CardContent className="space-y-7">
            <PreviewBlock label="Button variants">
              <div className="flex flex-wrap items-center gap-3">
                {buttonVariantsToShow.map((item) => (
                  <Button key={item.variant} type="button" variant={item.variant}>
                    {item.label}
                  </Button>
                ))}
              </div>
            </PreviewBlock>

            <PreviewBlock label="Sizes & states">
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="sm">
                  Small
                </Button>
                <Button type="button">Default</Button>
                <Button type="button" size="lg">
                  Large
                </Button>
                <Button type="button" variant="outline" disabled>
                  Disabled
                </Button>
                <Button type="button" disabled aria-busy="true">
                  <LoadingSpinner label="" size="sm" className="text-current" />
                  Loading
                </Button>
              </div>
            </PreviewBlock>

            <PreviewBlock label="Badge variants">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Destructive</Badge>
                <Badge variant="ghost">Ghost</Badge>
                <Badge variant="link">Link</Badge>
              </div>
            </PreviewBlock>

            <PreviewBlock label="StatusBadge tones">
              <div className="flex flex-wrap items-center gap-2.5">
                {statusToneSamples.map((item) => (
                  <StatusBadge key={item.tone} tone={item.tone} dot>
                    {item.label}
                  </StatusBadge>
                ))}
              </div>
            </PreviewBlock>

            <PreviewBlock label="Appointment statuses (backend enum)">
              <div className="flex flex-wrap items-center gap-2.5">
                {APPOINTMENT_STATUSES.map((status) => (
                  <AppointmentStatusBadge key={status} status={status} />
                ))}
              </div>
            </PreviewBlock>

            <PreviewBlock label="Payment statuses (backend enum)">
              <div className="flex flex-wrap items-center gap-2.5">
                {APPOINTMENT_PAYMENT_STATUSES.map((status) => (
                  <PaymentStatusBadge key={status} status={status} />
                ))}
              </div>
            </PreviewBlock>
          </CardContent>
        </Card>
      </PreviewSection>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="healthcare"
        eyebrow="Components"
        title="Healthcare components"
        description="Presentational healthcare components never fetch data. They accept typed props, handle missing optional values with clear fallbacks, and use the backend appointment enums for statuses."
      >
        <Card>
          <CardContent className="space-y-7">
            <PreviewBlock label="DoctorAvatar (sizes, availability dot, initials fallback)">
              <div className="flex flex-wrap items-end gap-5">
                <DoctorAvatar name="Doctor name" size="sm" available />
                <DoctorAvatar name="Doctor name" size="md" available={false} />
                <DoctorAvatar name="Doctor name" size="lg" available />
                <DoctorAvatar name="Doctor name" size="xl" />
                <DoctorAvatar name="" size="md" />
              </div>
            </PreviewBlock>

            <div className="grid gap-7 md:grid-cols-2">
              <PreviewBlock label="DoctorRating (with reviews, stars only, no reviews)">
                <div className="flex flex-col gap-3">
                  <DoctorRating rating={4.5} totalReviews={24} />
                  <DoctorRating rating={4} totalReviews={1} size="md" />
                  <DoctorRating rating={4.5} totalReviews={24} starsOnly />
                  <DoctorRating rating={null} totalReviews={0} />
                  <DoctorRating />
                </div>
              </PreviewBlock>

              <PreviewBlock label="SpecializationBadge & ConsultationFee">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <SpecializationBadge specialization="Specialization" />
                    <SpecializationBadge specialization={null} />
                  </div>
                  <div className="flex flex-wrap items-end gap-6">
                    <ConsultationFee amount={500} showLabel />
                    <ConsultationFee amount={750} currency="USD" size="lg" showLabel />
                    <ConsultationFee amount={null} showLabel />
                  </div>
                </div>
              </PreviewBlock>
            </div>
          </CardContent>
        </Card>

        <PreviewBlock label="DashboardStatCard">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardStatCard
              label="Metric label"
              value="24"
              icon={CalendarCheck}
              description="Placeholder value"
              trend={{ label: "+12%", direction: "up" }}
            />
            <DashboardStatCard
              label="Metric label"
              value="1,248"
              icon={Wallet}
              tone="success"
              description="Placeholder value"
              trend={{ label: "+8.4%", direction: "up" }}
            />
            <DashboardStatCard
              label="Metric label"
              value="6"
              icon={Clock}
              tone="warning"
              description="Placeholder value"
              trend={{ label: "-2", direction: "down" }}
            />
            <DashboardStatCard
              label="Metric label"
              value={null}
              icon={Users}
              tone="secondary"
              description="Shown when a value is missing"
            />
          </div>
        </PreviewBlock>

        <PreviewBlock label="DoctorCard (placeholder values, then missing-value fallbacks)">
          <div className="grid gap-4 lg:grid-cols-2">
            <DoctorCard
              doctor={placeholderDoctor}
              actions={
                <Button type="button" size="sm" variant="outline">
                  Sample action
                </Button>
              }
            />
            <DoctorCard
              doctor={sparseDoctor}
              actions={
                <Button type="button" size="sm" variant="outline">
                  Sample action
                </Button>
              }
            />
          </div>
        </PreviewBlock>

        <PreviewBlock label="AppointmentCard (patient perspective, operator perspective with missing values)">
          <div className="grid gap-4 lg:grid-cols-2">
            <AppointmentCard
              appointment={placeholderPatientAppointment}
              perspective="patient"
              showId
              actions={
                <Button type="button" size="sm" variant="outline">
                  Sample action
                </Button>
              }
            />
            <AppointmentCard
              appointment={placeholderOperatorAppointment}
              perspective="operator"
              actions={
                <Button type="button" size="sm" variant="outline">
                  Sample action
                </Button>
              }
            />
          </div>
        </PreviewBlock>
      </PreviewSection>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="feedback"
        eyebrow="Components"
        title="Feedback, alerts & loading states"
        description="Empty, error, and loading components keep asynchronous states predictable and accessible."
      >
        <Card>
          <CardContent className="space-y-7">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-dashed border-border">
                <EmptyState
                  title="Nothing to show yet"
                  description="Empty states explain what will appear here and offer a clear next step."
                />
              </div>
              <div className="rounded-xl border border-dashed border-border">
                <ErrorState
                  title="Could not load this section"
                  description="Error states explain what happened and offer a way to recover."
                />
              </div>
            </div>

            <PreviewBlock label="Alerts">
              <div className="grid gap-3">
                <Alert>
                  <ShieldCheck aria-hidden="true" />
                  <AlertTitle>Default alert</AlertTitle>
                  <AlertDescription>Neutral guidance using the primary accent.</AlertDescription>
                </Alert>
                <Alert variant="info">
                  <Info aria-hidden="true" />
                  <AlertTitle>Info alert</AlertTitle>
                  <AlertDescription>Informational message using the secondary blue.</AlertDescription>
                </Alert>
                <Alert variant="success">
                  <CircleCheck aria-hidden="true" />
                  <AlertTitle>Success alert</AlertTitle>
                  <AlertDescription>Confirms a completed action.</AlertDescription>
                </Alert>
                <Alert variant="warning">
                  <TriangleAlert aria-hidden="true" />
                  <AlertTitle>Warning alert</AlertTitle>
                  <AlertDescription>Highlights something that needs attention.</AlertDescription>
                </Alert>
                <Alert variant="destructive">
                  <CircleAlert aria-hidden="true" />
                  <AlertTitle>Destructive alert</AlertTitle>
                  <AlertDescription>Explains an error or blocked action.</AlertDescription>
                </Alert>
              </div>
            </PreviewBlock>

            <PreviewBlock label="LoadingSpinner">
              <div className="flex flex-wrap items-center gap-6">
                <LoadingSpinner size="sm" label="Small loading spinner" />
                <LoadingSpinner size="md" label="Medium loading spinner" />
                <LoadingSpinner size="lg" label="Large loading spinner" />
              </div>
            </PreviewBlock>

            <PreviewBlock label="LoadingSkeleton">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-xl border border-border p-4">
                  <LoadingSkeleton variant="stat" />
                </div>
                <div className="rounded-xl border border-border p-4">
                  <LoadingSkeleton variant="card" />
                </div>
                <div className="rounded-xl border border-border p-4">
                  <LoadingSkeleton variant="list" count={3} />
                </div>
                <div className="rounded-xl border border-border p-4 xl:col-span-2">
                  <LoadingSkeleton variant="text" count={4} />
                </div>
                <div className="rounded-xl border border-border p-4">
                  <LoadingSkeleton variant="form" count={3} />
                </div>
              </div>
            </PreviewBlock>
          </CardContent>
        </Card>
      </PreviewSection>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="interactive"
        eyebrow="Components"
        title="Forms & interactive examples"
        description="Try the React Hook Form + Zod foundation, inputs, menus, dialogs, and pagination. Submitting the form only validates locally and simulates a request."
      >
        <InteractivePreview />
      </PreviewSection>

      {/* ------------------------------------------------------------------ */}
      <PreviewSection
        id="navigation"
        eyebrow="Navigation"
        title="Public & dashboard navigation"
        description="The public navbar and footer wrap this page. Dashboard layouts add a sidebar from 1024px, a mobile Sheet menu below it, breadcrumbs, and optional header actions or user summary. Navigation is configured centrally in src/constants/navigation.ts."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Breadcrumbs</CardTitle>
              <CardDescription>
                Semantic trail with a current-page marker. The dashboard header shows it from the
                sm breakpoint and falls back to the workspace name on phones.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-border bg-background p-4">
                <Breadcrumbs
                  items={[
                    { label: "Patient dashboard", href: ROUTES.patient.home },
                    { label: "Appointments", href: ROUTES.patient.appointments },
                    { label: "Appointment details" },
                  ]}
                />
              </div>
            </CardContent>
          </Card>

          {USER_ROLES.map((role) => (
            <Card key={role}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="size-4 text-primary-strong" aria-hidden="true" />
                  {ROLE_META[role].portalName}
                </CardTitle>
                <CardDescription>
                  Role key: <code className="font-mono text-xs">{role}</code>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2 text-sm text-foreground">
                  {DASHBOARD_NAVIGATION[role].map((item, index) => (
                    <li key={item.href} className="flex items-center gap-2.5">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-[11px] text-muted-foreground">
                        {index + 1}
                      </span>
                      <span>{item.label}</span>
                      <code className="ml-auto hidden font-mono text-[11px] text-muted-foreground sm:inline">
                        {item.href}
                      </code>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Dashboard layout previews</CardTitle>
            <CardDescription>
              Each workspace already renders inside the shared DashboardLayout with its own role
              navigation. Open a placeholder workspace to inspect the sidebar, mobile Sheet menu,
              and header.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {USER_ROLES.map((role) => (
              <a
                key={role}
                href={ROLE_META[role].homePath}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
              >
                Open {ROLE_META[role].portalName.toLowerCase()}
              </a>
            ))}
          </CardContent>
        </Card>
      </PreviewSection>
    </ResponsiveContainer>
  );
}
