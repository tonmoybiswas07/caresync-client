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

export interface UpcomingAppointmentsProps {
  status: AsyncResourceStatus;
  appointments: readonly PatientAppointmentView[];
  errorMessage: string | null;
  onRetry: () => void;
  onViewDetails: (view: PatientAppointmentView) => void;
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
 * Upcoming (active-status) appointments for the authenticated patient.
 * Handles loading, error + retry, empty and success states with real API data.
 */
export function UpcomingAppointments({
  status,
  appointments,
  errorMessage,
  onRetry,
  onViewDetails,
  className,
}: UpcomingAppointmentsProps) {
  return (
    <section
      aria-labelledby="upcoming-appointments-heading"
      className={cn("flex flex-col gap-4", className)}
    >
      <div className="space-y-1">
        <h2 id="upcoming-appointments-heading" className={TYPOGRAPHY.sectionTitle}>
          Upcoming Appointments
        </h2>
        <p className={TYPOGRAPHY.sectionDescription}>
          Active appointments that are pending, confirmed, or in progress.
        </p>
      </div>

      {status === "loading" ? <UpcomingSkeleton /> : null}

      {status === "error" ? (
        <Card className="gap-0 py-2">
          <ErrorState
            title="We couldn't load your upcoming appointments"
            description={
              errorMessage ??
              "Something went wrong while loading this section. Please try again."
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
            description="Find a verified specialist and check their available consultation slots."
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
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onViewDetails(view)}
                      aria-label={`View details for appointment with ${doctorLabel}`}
                    >
                      <Eye className="size-4" aria-hidden="true" />
                      View Details
                    </Button>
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
