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
  Sparkles,
  Stethoscope,
  UserRound,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ApiStatusCard } from "@/components/shared/api-status-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_META, USER_ROLES } from "@/constants/roles";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

const setupChecks = [
  "Next.js App Router with TypeScript strict mode",
  "Tailwind CSS v4 design tokens and shadcn/ui primitives",
  "Axios API client, Zod schemas, and React Hook Form ready",
  "Auth-ready providers and role-based route groups",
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

/**
 * Temporary CareSync setup page for Stage 04, Part 01.
 * It will be replaced by the full public homepage in a later stage.
 */
export default function HomePage() {
  return (
    <>
      <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-hero-glow">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dot-grid opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]"
        />

        <Container className="relative grid items-start gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-24">
          <div className="flex flex-col items-start gap-6">
            <Badge
              variant="secondary"
              className="h-7 gap-1.5 rounded-full border border-primary/10 bg-card/80 px-3 text-xs font-medium text-primary shadow-xs backdrop-blur"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              Next-Gen Telehealth &amp; Specialist Care Booking
            </Badge>

            <div className="space-y-4">
              <h1
                id="hero-heading"
                className="font-heading text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
              >
                CareSync
              </h1>
              <p className="max-w-xl font-heading text-xl font-semibold tracking-tight text-foreground/90 sm:text-2xl">
                Specialist care, kept in sync.
              </p>
              <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                CareSync is a next-gen telehealth and specialist care booking platform — connecting
                patients with verified specialists for online consultations, appointments,
                prescriptions, and follow-up care.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <a
                href="#api-status"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 rounded-xl px-5 text-sm shadow-sm shadow-primary/25",
                )}
              >
                <Activity className="size-4" aria-hidden="true" />
                Check API connection
              </a>
              <a
                href="#foundation"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 rounded-xl bg-card/80 px-5 text-sm backdrop-blur",
                )}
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
                <CircleCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Patient, operator &amp; admin areas
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CircleCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Backend-enforced access control
              </li>
            </ul>
          </div>

          <div id="api-status" className="scroll-mt-24 space-y-4">
            <Card className="gap-4 rounded-2xl border-0 bg-card/90 py-5 shadow-lg shadow-primary/5 ring-1 ring-border/80 backdrop-blur">
              <CardHeader className="gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <span
                      className="flex size-7 items-center justify-center rounded-lg bg-accent text-primary"
                      aria-hidden="true"
                    >
                      <Layers className="size-4" />
                    </span>
                    Foundation status
                  </CardTitle>
                  <Badge className="h-6 gap-1.5 rounded-full px-2.5 text-xs font-medium">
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
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm leading-relaxed text-foreground/90"
                    >
                      <CircleCheck
                        className="mt-0.5 size-4 shrink-0 text-primary"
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
        </Container>
      </section>

      <section
        aria-labelledby="foundation-heading"
        id="foundation"
        className="scroll-mt-20 border-t border-border/60 bg-card/40 py-16 sm:py-20"
      >
        <Container className="space-y-10">
          <div className="max-w-2xl space-y-3">
            <Badge
              variant="outline"
              className="rounded-full border-primary/20 bg-card px-3 text-primary"
            >
              Frontend foundation
            </Badge>
            <h2
              id="foundation-heading"
              className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Everything the first feature needs
            </h2>
            <p className="text-base leading-7 text-muted-foreground">
              This temporary setup page confirms the CareSync client is ready to grow. The
              foundation covers routing, styling, API communication, validation, and feedback —
              without any business features or mock data.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {foundationItems.map(({ icon: Icon, title, description }) => (
              <Card
                key={title}
                className="gap-0 rounded-2xl border-0 py-5 shadow-sm ring-1 ring-border/70 transition-shadow hover:shadow-md"
              >
                <CardHeader className="gap-2">
                  <div
                    className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary"
                    aria-hidden="true"
                  >
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="mt-2 text-base font-semibold">{title}</CardTitle>
                  <CardDescription className="leading-relaxed">{description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="portals-heading"
        id="portals"
        className="scroll-mt-20 border-t border-border/60 py-16 sm:py-20"
      >
        <Container className="space-y-10">
          <div className="max-w-2xl space-y-3">
            <Badge
              variant="outline"
              className="rounded-full border-primary/20 bg-card px-3 text-primary"
            >
              Role-based architecture
            </Badge>
            <h2
              id="portals-heading"
              className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              One platform, three workspaces
            </h2>
            <p className="text-base leading-7 text-muted-foreground">
              Route groups and shared role types are ready for the patient, operator, and admin
              experiences. Each workspace currently renders a clearly marked placeholder.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {USER_ROLES.map((role) => {
              const meta = ROLE_META[role];
              const Icon = portalIcons[role];

              return (
                <Link
                  key={role}
                  href={meta.homePath}
                  className="group flex flex-col gap-4 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border/80 transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none"
                      aria-hidden="true"
                    >
                      <Icon className="size-5" />
                    </span>
                    <Badge variant="outline" className="rounded-full text-muted-foreground">
                      Route group ready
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

                  <span className="mt-auto inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-primary">
                    Open placeholder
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
            Next step: connect authentication and replace these placeholders with role-specific
            workspaces. Actual access control always remains enforced by the CareSync API.
          </p>
        </Container>
      </section>
    </>
  );
}
