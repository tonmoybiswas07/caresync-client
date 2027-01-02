import { CalendarDays, Clock, Eye } from "lucide-react";
import Link from "next/link";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/healthcare/appointment-status-badge";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { buttonVariants } from "@/components/ui/button";
import { APPOINTMENT_PAYMENT_STATUS_META } from "@/constants/appointment";
import { ROUTES } from "@/constants/routes";
import { formatDate, formatTimeRange } from "@/lib/format";
import type { PatientAppointmentView } from "@/lib/patient-dashboard";
import { cn } from "@/lib/utils";

export interface AppointmentHistoryRowProps {
  view: PatientAppointmentView;
}

/**
 * One row of the appointment history list. Shows the doctor (from the public
 * profile when available), date/time, backend status and payment status, the
 * appointment reference, and a Next.js link to the details page.
 */
export function AppointmentHistoryRow({ view }: AppointmentHistoryRowProps) {
  const { appointment, doctor } = view;
  const doctorLabel = doctor?.name ?? "Doctor details unavailable";
  const dateLabel = formatDate(appointment.appointmentDate) ?? "Date to be confirmed";
  const timeLabel =
    formatTimeRange(appointment.startTime, appointment.endTime) ?? "Time to be confirmed";
  const hasPaymentStatus =
    APPOINTMENT_PAYMENT_STATUS_META[appointment.paymentStatus] !== undefined;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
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
              <CalendarDays className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
              <dt className="sr-only">Appointment date</dt>
              <dd>{dateLabel}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
              <dt className="sr-only">Appointment time</dt>
              <dd>{timeLabel}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            {hasPaymentStatus ? (
              <span className="inline-flex items-center gap-1.5">
                <span>Payment</span>
                <PaymentStatusBadge status={appointment.paymentStatus} />
              </span>
            ) : null}
            <span className="font-mono break-all">#{appointment.id}</span>
          </div>
        </div>
      </div>

      <Link
        href={ROUTES.patient.appointmentDetails(appointment.id)}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "shrink-0 self-start sm:self-center",
        )}
        aria-label={`View details for appointment with ${doctorLabel}`}
      >
        <Eye className="size-4" aria-hidden="true" />
        View Details
      </Link>
    </li>
  );
}
