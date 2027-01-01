import { Mail, Phone, ShieldCheck } from "lucide-react";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

export interface PatientProfileSummaryProps {
  /** Authenticated patient from `useAuth()` (backend-validated safe user). */
  user: User | null;
  className?: string;
}

/**
 * Summary of the authenticated patient's account information.
 *
 * Uses only the safe user fields returned by the auth provider: name, email
 * and `profileImage` (with an initials fallback). The backend user model has no
 * phone field, so the phone row shows an honest "Not provided" state. No
 * sensitive medical information is displayed and no edit action is shown
 * because `/patient/profile` does not exist yet.
 */
export function PatientProfileSummary({ user, className }: PatientProfileSummaryProps) {
  const fullName = user?.name?.trim() || "Patient";
  const email = user?.email?.trim() || null;

  return (
    <Card className={cn("gap-0", className)}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary-strong"
            aria-hidden="true"
          >
            <ShieldCheck className="size-4" />
          </span>
          <div className="min-w-0">
            <CardTitle>Profile summary</CardTitle>
            <CardDescription>Your CareSync patient account.</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <DoctorAvatar name={fullName} src={user?.profileImage} size="lg" />
          <div className="min-w-0">
            <p className="font-heading text-base font-semibold tracking-tight text-foreground">
              {fullName}
            </p>
            <p className={TYPOGRAPHY.caption}>Patient account</p>
          </div>
        </div>

        <dl className="space-y-3.5 text-sm">
          <div className="flex items-start gap-2.5">
            <Mail
              className="mt-0.5 size-4 shrink-0 text-primary-strong"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Email</dt>
              <dd className="font-medium break-all text-foreground">
                {email ?? "Not provided"}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone
              className="mt-0.5 size-4 shrink-0 text-primary-strong"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Phone number</dt>
              <dd className="font-medium text-muted-foreground">Not provided</dd>
            </div>
          </div>
        </dl>

        <p className={TYPOGRAPHY.caption}>
          CareSync accounts don&apos;t include a phone number yet. Profile editing will be
          available once the profile page is implemented.
        </p>
      </CardContent>
    </Card>
  );
}
