import { CalendarDays, CalendarX2, Clock, Eye, RefreshCw } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/healthcare/appointment-status-badge";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { APPOINTMENT_PAYMENT_STATUS_META } from "@/constants/appointment";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import { formatDate, formatTimeRange } from "@/lib/format";
import type { PatientAppointmentView } from "@/lib/patient-dashboard";
import { cn } from "@/lib/utils";

export interface RecentAppointmentsProps {
  status: AsyncResourceStatus;
  appointments: readonly PatientAppointmentView[];
  errorMessage: string | null;
  onRetry: () => void;
  className?: string;
}

/**
 * Most recent appointments (all statuses), ordered by appointment date/time
 * descending. Shows a responsive list on every viewport with status and
 * payment badges taken from the backend enums.
 */
export function RecentAppointments({
  status,
  appointments,
  errorMessage,
  onRetry,
  className,
}: RecentAppointmentsProps) {
  return (
    <section
      aria-labelledby="recent-appointments-heading"
      className={cn("flex flex-col gap-4", className)}
    >
      <div className="space-y-1">
        <h2 id="recent-appointments-heading" className={TYPOGRAPHY.sectionTitle}>
          Recent Appointments
        </h2>
        <p className={TYPOGRAPHY.sectionDescription}>
          Your latest appointments across every status, most recent first.
        </p>
      </div>

      {status === "loading" ? (
        <Card className="gap-0 py-5">
          <div role="status" aria-live="polite" className="px-5">
            <span className="sr-only">Loading recent appointments…</span>
            <LoadingSkeleton variant="list" count={4} decorative />
          </div>
        </Card>
      ) : null}

      {status === "error" ? (
        <Card className="gap-0 py-2">
          <ErrorState
            title="We couldn't load your recent appointments"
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
            title="No recent appointments yet."
            description="When you book an appointment, it will appear here with its status and payment details."
          />
        </Card>
      ) : null}

      {status === "success" && appointments.length > 0 ? (
        <Card className="gap-0 py-5">
          <ul className="divide-y divide-border px-5">
            {appointments.map((view) => {
              const { appointment, doctor } = view;
              const doctorLabel = doctor?.name ?? "Doctor details unavailable";
              const dateLabel = formatDate(appointment.appointmentDate) ?? "Date to be confirmed";
              const timeLabel =
                formatTimeRange(appointment.startTime, appointment.endTime) ??
                "Time to be confirmed";
              const hasPaymentStatus =
                APPOINTMENT_PAYMENT_STATUS_META[appointment.paymentStatus] !== undefined;

              return (
                <li
                  key={appointment.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <DoctorAvatar
                      name={doctor?.name ?? "Doctor"}
                      src={doctor?.profileImage}
                      size="md"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                        <h3 className="min-w-0 font-heading text-sm font-semibold tracking-tight text-foreground">
                          {doctorLabel}
                        </h3>
                        <AppointmentStatusBadge status={appointment.status} />
                      </div>

                      {doctor?.specialization ? (
                        <p className="text-sm text-muted-foreground">{doctor.specialization}</p>
                      ) : null}

                      <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays
                            className="size-4 shrink-0 text-primary-strong"
                            aria-hidden="true"
                          />
                          <dt className="sr-only">Appointment date</dt>
                          <dd>{dateLabel}</dd>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock
                            className="size-4 shrink-0 text-primary-strong"
                            aria-hidden="true"
                          />
                          <dt className="sr-only">Appointment time</dt>
                          <dd>{timeLabel}</dd>
                        </div>
                      </dl>

                      {hasPaymentStatus ? (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span>Payment</span>
                          <PaymentStatusBadge status={appointment.paymentStatus} />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    href={ROUTES.patient.appointmentDetails(appointment.id)}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "self-start sm:self-center",
                    )}
                    aria-label={`View details for appointment with ${doctorLabel}`}
                  >
                    <Eye className="size-4" aria-hidden="true" />
                    View Details
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
    </section>
  );
}
