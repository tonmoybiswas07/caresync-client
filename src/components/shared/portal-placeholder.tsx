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
import { PageHeader } from "@/components/shared/page-header";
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
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={`${meta.label} workspace`}
        title={meta.portalName}
        description={meta.description}
        actions={
          <Badge variant="secondary" className="gap-1.5">
            <Icon className="size-3.5" aria-hidden="true" />
            Placeholder
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>What will live here</CardTitle>
            <CardDescription>Planned capabilities for this workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {roleHighlights[role].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
                >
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

        <Card className="bg-muted/40">
          <CardHeader>
            <CardTitle>Foundation placeholder</CardTitle>
            <CardDescription>No business features are implemented in this stage.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <ShieldCheck aria-hidden="true" />
              <AlertTitle>Access control stays on the backend</AlertTitle>
              <AlertDescription>
                Sign-in is available for patients, operators, and administrators. Role-based route
                guards and workspace features arrive in later stages. This page contains no
                patient, doctor, or appointment records, and the CareSync API rejects
                unauthenticated requests to protected endpoints.
              </AlertDescription>
            </Alert>
            <Link href={ROUTES.home} className={cn(buttonVariants({ variant: "outline" }))}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
