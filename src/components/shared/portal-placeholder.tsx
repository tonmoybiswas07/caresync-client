import {
  ArrowLeft,
  CircleCheck,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_META } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

const roleIcons: Record<UserRole, LucideIcon> = {
  patient: UserRound,
  operator: Stethoscope,
  admin: LayoutDashboard,
};

const roleHighlights: Record<UserRole, readonly string[]> = {
  patient: [
    "Browse verified specialists and view public doctor profiles",
    "Book available consultation slots and manage appointments",
    "Track payments, prescriptions, and reviews in one place",
  ],
  operator: [
    "Create and maintain a doctor profile for admin verification",
    "Publish and manage consultation availability slots",
    "Handle booked appointments and issue prescriptions",
  ],
  admin: [
    "Review the doctor verification queue and approve or reject profiles",
    "Manage users, operators, account status, and role access",
    "Oversee departments, clinics, and platform-wide activity",
  ],
};

/**
 * Honest placeholder for a role workspace. It contains no records and no mock
 * authentication; real workspace features arrive in later stages.
 */
export function PortalPlaceholder({ role }: { role: UserRole }) {
  const meta = ROLE_META[role];
  const Icon = roleIcons[role];

  return (
    <Container className="flex flex-col gap-8 py-12 sm:py-16">
      <div className="max-w-2xl space-y-4">
        <Badge
          variant="secondary"
          className="h-6 gap-1.5 rounded-full px-3 text-xs font-medium text-secondary-foreground"
        >
          <Icon className="size-3.5 text-primary" aria-hidden="true" />
          {meta.label} workspace
        </Badge>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {meta.portalName}
        </h1>
        <p className="text-base leading-7 text-muted-foreground sm:text-lg">{meta.description}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl border-0 py-6 shadow-sm ring-1 ring-border/80">
          <CardHeader className="gap-1.5">
            <CardTitle className="text-base font-semibold">What will live here</CardTitle>
            <CardDescription>Planned capabilities for this workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {roleHighlights[role].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90"
                >
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-0 bg-muted/40 py-6 ring-1 ring-border/70">
          <CardHeader className="gap-1.5">
            <CardTitle className="text-base font-semibold">Foundation placeholder</CardTitle>
            <CardDescription>
              No business features are implemented in this stage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="rounded-xl border-primary/15 bg-card/80">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <AlertTitle>Access control stays on the backend</AlertTitle>
              <AlertDescription>
                Sign-in and role-based navigation arrive with the authentication stage. This page
                contains no patient, doctor, or appointment records, and the CareSync API rejects
                unauthenticated requests to protected endpoints.
              </AlertDescription>
            </Alert>
            <Link
              href={ROUTES.home}
              className={cn(buttonVariants({ variant: "outline" }), "h-9 rounded-lg px-3.5")}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </CardContent>
        </Card>
      </div>
    </Container>
  );
}
