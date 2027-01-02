import { ArrowLeft, CalendarX2, FileQuestion, ShieldAlert, Stethoscope } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export type AppointmentUnavailableReason = "invalid" | "not-found" | "forbidden";

export interface AppointmentUnavailableStateProps {
  reason: AppointmentUnavailableReason;
  className?: string;
}

const UNAVAILABLE_COPY: Record<
  AppointmentUnavailableReason,
  { title: string; description: string; icon: typeof CalendarX2 }
> = {
  invalid: {
    title: "This appointment link isn't valid",
    description:
      "The address doesn't include a valid appointment ID. Check the link, or open My Appointments to find your visit.",
    icon: FileQuestion,
  },
  "not-found": {
    title: "Appointment not found",
    description:
      "We couldn't find this appointment on your account. It may have been removed, or the link may be incorrect.",
    icon: CalendarX2,
  },
  forbidden: {
    title: "You don't have access to this appointment",
    description:
      "This appointment isn't available on your account. Only the patient who booked an appointment can view its details.",
    icon: ShieldAlert,
  },
};

/**
 * Dedicated page states for malformed appointment links, missing appointments
 * (`404`) and appointments that do not belong to the signed-in patient (`403`).
 *
 * The backend's exact reason for an unauthorized record is intentionally not
 * disclosed, and none of these states ever renders appointment data from a
 * previous page or a failed request.
 */
export function AppointmentUnavailableState({
  reason,
  className,
}: AppointmentUnavailableStateProps) {
  const copy = UNAVAILABLE_COPY[reason];
  const Icon = copy.icon;

  return (
    <section
      aria-labelledby="appointment-unavailable-heading"
      className={cn(
        "mx-auto flex max-w-xl flex-col items-center gap-5 rounded-2xl border border-border bg-card px-5 py-10 text-center shadow-card sm:px-8 sm:py-12",
        className,
      )}
    >
      <span
        className="flex size-12 items-center justify-center rounded-full bg-primary-subtle text-primary-strong"
        aria-hidden="true"
      >
        <Icon className="size-6" />
      </span>

      <div className="space-y-2">
        <h1 id="appointment-unavailable-heading" className={TYPOGRAPHY.pageTitle}>
          {copy.title}
        </h1>
        <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
          {copy.description}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href={ROUTES.patient.appointments} className={cn(buttonVariants({ size: "lg" }))}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          My Appointments
        </Link>
        <Link
          href={ROUTES.doctors}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
        >
          <Stethoscope className="size-4" aria-hidden="true" />
          Find Doctors
        </Link>
      </div>
    </section>
  );
}
