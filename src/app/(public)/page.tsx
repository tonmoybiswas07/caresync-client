import {
  Activity,
  ArrowRight,
  CircleCheck,
  ClipboardList,
  Layers,
  LayoutDashboard,
  Palette,
  PlugZap,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { ApiStatusCard } from "@/components/shared/api-status-card";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_META, USER_ROLES } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

const setupChecks = [
  "Next.js App Router with TypeScript strict mode",
  "Tailwind CSS v4 design tokens and shadcn/ui primitives",
  "Axios API client, Zod schemas, and React Hook Form ready",
  "Healthcare components, dashboard layouts and role navigation",
] as const;

const foundationItems: ReadonlyArray<{
  icon: LucideIcon;
  title: string;
  description: string;
}> = [
  {
    icon: Layers,
    title: "App Router architecture",
    description:
      "Server Components by default, with route groups ready for public, auth, patient, operator, and admin areas.",
  },
  {
    icon: PlugZap,
    title: "Centralized API client",
    description:
      "One Axios instance for the v1 API with timeouts, JWT integration points, and normalized errors for every status.",
  },
  {
    icon: ClipboardList,
    title: "Type-safe forms",
    description:
      "React Hook Form and Zod schemas mirror the backend validation rules so client checks match what the API expects.",
  },
  {
    icon: Palette,
    title: "Tailwind CSS v4 + shadcn/ui",
    description:
      "Medical teal-blue tokens, rounded surfaces, and accessible primitives form the base of the design system.",
  },
  {
    icon: ShieldCheck,
    title: "Role-aware foundation",
    description:
      "Shared role types for patient, operator, and admin. Access control always stays enforced by the backend.",
  },
  {
    icon: Workflow,
    title: "Providers and feedback",
    description:
      "Auth-ready state, Sonner toasts, loading skeletons, and error boundaries are wired in from day one.",
  },
];

const portalIcons: Record<UserRole, LucideIcon> = {
  patient: UserRound,
  operator: Stethoscope,
  admin: LayoutDashboard,
};

const isDevPreviewEnabled = process.env.NODE_ENV !== "production";

/**
 * Temporary CareSync setup page.
 * It will be replaced by the full public homepage in a later stage.
 */
export default function HomePage() {
  return (
    <>
      <section aria-labelledby="hero-heading" className="relative overflow-hidden border-b border-border bg-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]"
        />

        <ResponsiveContainer className="relative grid items-start gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-20">
          <div className="flex flex-col items-start gap-6">
            <Badge variant="secondary" className="h-7 gap-1.5 px-3">
              Next-gen telehealth &amp; specialist care booking
            </Badge>

            <div className="space-y-4">
              <h1
                id="hero-heading"
                className="font-heading text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
              >
                CareSync
              </h1>
              <p className="max-w-xl font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Specialist care, kept in sync.
              </p>
              <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                CareSync is a next-gen telehealth and specialist care booking platform — connecting
                patients with verified specialists for online consultations, appointments,
                prescriptions, and follow-up care.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <a href="#api-status" className={cn(buttonVariants({ size: "lg" }))}>
                <Activity className="size-4" aria-hidden="true" />
                Check API connection
              </a>
              <a
                href="#foundation"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              >
                Explore the foundation
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>

            <ul
              className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-muted-foreground"
              aria-label="Platform highlights"
            >
              <li className="inline-flex items-center gap-1.5">
                <CircleCheck className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
                Patient, operator &amp; admin areas
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CircleCheck className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
                Backend-enforced access control
              </li>
            </ul>
          </div>

          <div id="api-status" className="scroll-mt-24 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <span
                      className="flex size-7 items-center justify-center rounded-lg bg-primary-subtle text-primary-strong"
                      aria-hidden="true"
                    >
                      <Layers className="size-4" />
                    </span>
                    Foundation status
                  </CardTitle>
                  <Badge className="gap-1.5">
                    <span
                      className="size-1.5 rounded-full bg-primary-foreground"
                      aria-hidden="true"
                    />
                    Frontend ready
                  </Badge>
                </div>
                <CardDescription>
                  Everything the first feature stage needs is in place.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {setupChecks.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-foreground">
                      <CircleCheck
                        className="mt-0.5 size-4 shrink-0 text-primary-strong"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <ApiStatusCard />
          </div>
        </ResponsiveContainer>
      </section>

      <section
        aria-labelledby="foundation-heading"
        id="foundation"
        className="scroll-mt-20 py-14 sm:py-20"
      >
        <ResponsiveContainer className="space-y-8 sm:space-y-10">
          <SectionHeading
            id="foundation-heading"
            eyebrow="Frontend foundation"
            title="Everything the first feature needs"
            description="This temporary setup page confirms the CareSync client is ready to grow. The foundation covers routing, styling, API communication, validation, and feedback — without any business features or mock data."
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {foundationItems.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  <div
                    className="flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-primary-strong"
                    aria-hidden="true"
                  >
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="mt-2">{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>

          {isDevPreviewEnabled ? (
            <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="font-heading text-sm font-semibold tracking-tight text-foreground">
                  Development-only component preview
                </p>
                <p className="text-sm text-muted-foreground">
                  Inspect design tokens, healthcare components, forms, and loading states locally.
                  This route returns 404 in production builds.
                </p>
              </div>
              <Link
                href={ROUTES.designSystem}
                className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
              >
                Open component preview
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </ResponsiveContainer>
      </section>

      <section
        aria-labelledby="portals-heading"
        id="portals"
        className="scroll-mt-20 border-t border-border py-14 sm:py-20"
      >
        <ResponsiveContainer className="space-y-8 sm:space-y-10">
          <SectionHeading
            id="portals-heading"
            eyebrow="Role-based architecture"
            title="One platform, three workspaces"
            description="Route groups, shared role types, and dashboard layouts are ready for the patient, operator, and admin experiences. Each workspace currently renders a clearly marked placeholder."
          />

          <div className="grid gap-4 md:grid-cols-3">
            {USER_ROLES.map((role) => {
              const meta = ROLE_META[role];
              const Icon = portalIcons[role];

              return (
                <Link
                  key={role}
                  href={meta.homePath}
                  className="group flex flex-col gap-4 rounded-xl bg-card p-6 shadow-card ring-1 ring-border transition-shadow hover:shadow-card-hover hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="flex size-11 items-center justify-center rounded-xl bg-primary-subtle text-primary-strong transition-colors group-hover:bg-primary-strong group-hover:text-primary-foreground"
                      aria-hidden="true"
                    >
                      <Icon className="size-5" />
                    </span>
                    <Badge variant="outline" className="text-muted-foreground">
                      Placeholder
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                      {meta.portalName}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {meta.description}
                    </p>
                  </div>

                  <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-primary-strong">
                    Open workspace
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>

          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Next step: replace these workspace placeholders with role-specific features. Sign-in
            is live for every role, and actual access control always remains enforced by the
            CareSync API.
          </p>
        </ResponsiveContainer>
      </section>
    </>
  );
}
