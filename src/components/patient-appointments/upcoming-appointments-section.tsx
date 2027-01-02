import { CalendarX2, Eye, RefreshCw, Stethoscope } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { AppointmentCard } from "@/components/healthcare/appointment-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import { toAppointmentSummary, type PatientAppointmentView } from "@/lib/patient-dashboard";
import { cn } from "@/lib/utils";

export interface UpcomingAppointmentsSectionProps {
  status: AsyncResourceStatus;
  /** Active-status appointments (pending, confirmed, in progress), soonest first. */
  appointments: readonly PatientAppointmentView[];
  errorMessage: string | null;
  onRetry: () => void;
  className?: string;
}

function UpcomingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="grid gap-4 md:grid-cols-2">
      <span className="sr-only">Loading upcoming appointments…</span>
      {Array.from({ length: 2 }).map((_, index) => (
        <LoadingSkeleton key={index} variant="card" decorative />
      ))}
    </div>
  );
}

/**
 * Upcoming section of `/patient/appointments`.
 *
 * "Upcoming" maps to the backend's active statuses (`pending`, `confirmed`,
 * `in_progress`), every one of which the backend allows a patient to cancel.
 * Each card links to the appointment details page.
 */
export function UpcomingAppointmentsSection({
  status,
  appointments,
  errorMessage,
  onRetry,
  className,
}: UpcomingAppointmentsSectionProps) {
  return (
    <section
      aria-labelledby="upcoming-appointments-heading"
      className={cn("flex flex-col gap-4", className)}
    >
      <div className="space-y-1">
        <h2 id="upcoming-appointments-heading" className={TYPOGRAPHY.sectionTitle}>
          Upcoming appointments
        </h2>
        <p className={TYPOGRAPHY.sectionDescription}>
          Active appointments that are pending, confirmed, or in progress, soonest first.
        </p>
      </div>

      {status === "loading" ? <UpcomingSkeleton /> : null}

      {status === "error" ? (
        <Card className="gap-0 py-2">
          <ErrorState
            title="We couldn't load your upcoming appointments"
            description={
              errorMessage ??
              "Something went wrong while loading upcoming appointments. Please try again."
            }
            action={
              <Button type="button" variant="outline" onClick={onRetry}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        </Card>
      ) : null}

      {status === "success" && appointments.length === 0 ? (
        <Card className="gap-0 py-4">
          <EmptyState
            icon={CalendarX2}
            title="You have no upcoming appointments."
            description="Find a verified specialist and check their published consultation slots when you're ready to book."
            action={
              <Link href={ROUTES.doctors} className={cn(buttonVariants())}>
                <Stethoscope className="size-4" aria-hidden="true" />
                Find Doctors
              </Link>
            }
          />
        </Card>
      ) : null}

      {status === "success" && appointments.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {appointments.map((view) => {
            const summary = toAppointmentSummary(view);
            const doctorLabel = summary.doctorName ?? "Doctor";

            return (
              <li key={view.appointment.id} className="min-w-0">
                <AppointmentCard
                  appointment={summary}
                  perspective="patient"
                  showId
                  actions={
                    <Link
                      href={ROUTES.patient.appointmentDetails(view.appointment.id)}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                      aria-label={`View details for appointment with ${doctorLabel}`}
                    >
                      <Eye className="size-4" aria-hidden="true" />
                      View Details
                    </Link>
                  }
                />
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
