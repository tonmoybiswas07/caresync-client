import {
  CalendarCheck,
  CalendarDays,
  CircleCheck,
  Clock,
  Info,
  MapPin,
  Stethoscope,
  Video,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/healthcare/appointment-status-badge";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  APPOINTMENT_PAYMENT_STATUS_META,
  CONSULTATION_MODE_LABELS,
} from "@/constants/appointment";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { formatDate, formatTimeRange, humanizeEnum } from "@/lib/format";
import { formatUtcLongDateLabel, toUtcDateKey } from "@/lib/booking";
import { buildDoctorProfileHref } from "@/lib/doctor-search";
import { cn } from "@/lib/utils";
import type { AppointmentRecord } from "@/types/appointment";
import type { PublicDoctorSummary } from "@/types/doctor";

export interface BookingConfirmationProps {
  /** The appointment returned by `POST /api/v1/appointments` (HTTP 201). */
  appointment: AppointmentRecord;
  /** Public doctor profile used to show the doctor and resolve the clinic. */
  doctor: PublicDoctorSummary;
  className?: string;
}

function DetailItem({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-sm leading-6 font-medium break-words text-foreground">{children}</dd>
      </div>
    </div>
  );
}

/**
 * Shown only after `POST /api/v1/appointments` returns a real created
 * appointment. Every value comes from that response (and the public doctor
 * profile); the appointment status, payment status, fee and reference ID are
 * never assumed. In particular, a new appointment is typically `pending` and
 * `unpaid`, so the heading says "booked" rather than "confirmed" and no
 * payment is marked as collected.
 */
export function BookingConfirmation({
  appointment,
  doctor,
  className,
}: BookingConfirmationProps) {
  const doctorName = doctor.name.trim() || "Doctor";
  const specialty = doctor.specialization.trim();
  const dateKey = toUtcDateKey(appointment.appointmentDate);
  const dateLabel = dateKey
    ? formatUtcLongDateLabel(dateKey)
    : (formatDate(appointment.appointmentDate) ?? "Date to be confirmed");
  const timeLabel =
    formatTimeRange(appointment.startTime, appointment.endTime) ?? "Time to be confirmed";
  const modeLabel =
    CONSULTATION_MODE_LABELS[appointment.consultationMode] ??
    humanizeEnum(appointment.consultationMode);
  const clinic = appointment.clinicId
    ? doctor.clinics.find((item) => item.id === appointment.clinicId) ?? null
    : null;
  const paymentStatusLabel =
    APPOINTMENT_PAYMENT_STATUS_META[appointment.paymentStatus]?.label ??
    humanizeEnum(appointment.paymentStatus);

  return (
    <section
      aria-labelledby="booking-confirmation-heading"
      className={cn(
        "mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-card",
        className,
      )}
    >
      <div className="border-b border-border bg-success-subtle p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
          <span
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-success-strong text-success-foreground"
            aria-hidden="true"
          >
            <CircleCheck className="size-6" />
          </span>
          <div className="min-w-0 space-y-2">
            <h1 id="booking-confirmation-heading" className={TYPOGRAPHY.pageTitle}>
              Appointment booked successfully
            </h1>
            <p className="text-sm leading-6 text-success-subtle-foreground sm:text-base sm:leading-7">
              Your appointment with {doctorName} has been created. Keep your appointment ID handy
              for future visits.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <AppointmentStatusBadge status={appointment.status} />
              <PaymentStatusBadge status={appointment.paymentStatus} />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-7">
        <div className="rounded-xl border border-dashed border-primary/30 bg-primary-subtle/60 p-4">
          <p className="text-xs font-semibold tracking-wider text-primary-strong uppercase">
            Appointment ID
          </p>
          <p className="mt-1 font-mono text-sm break-all text-foreground select-all">
            {appointment.id}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Share this reference with the clinic if you need help with this booking.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4">
          <DoctorAvatar name={doctorName} src={doctor.profileImage} size="md" />
          <div className="min-w-0">
            <p className="font-heading text-base font-semibold tracking-tight text-foreground">
              {doctorName}
            </p>
            {specialty ? (
              <p className="text-sm leading-6 text-muted-foreground">{specialty}</p>
            ) : null}
          </div>
        </div>

        <dl className="grid gap-x-5 gap-y-4 rounded-xl border border-border p-4 sm:grid-cols-2">
          <DetailItem icon={CalendarDays} label="Date">
            {dateLabel}
          </DetailItem>

          <DetailItem icon={Clock} label="Time">
            <span className="tabular-nums">{timeLabel}</span>
          </DetailItem>

          <DetailItem icon={Video} label="Consultation">
            {modeLabel}
          </DetailItem>

          <DetailItem icon={Stethoscope} label="Consultation fee">
            <ConsultationFee amount={appointment.consultationFee} size="sm" />
          </DetailItem>

          {clinic ? (
            <div className="sm:col-span-2">
              <DetailItem icon={MapPin} label="Clinic">
                {clinic.name}
                {clinic.address.trim() || clinic.city?.trim() ? (
                  <span className="block text-xs leading-5 font-normal text-muted-foreground">
                    {[clinic.address.trim(), clinic.city?.trim()]
                      .filter((part): part is string => Boolean(part))
                      .join(", ")}
                  </span>
                ) : null}
              </DetailItem>
            </div>
          ) : null}
        </dl>

        <Alert variant="info">
          <Info aria-hidden="true" />
          <AlertDescription>
            No payment was collected on this page. Your appointment&apos;s current payment status
            is <span className="font-semibold">{paymentStatusLabel}</span>.
          </AlertDescription>
        </Alert>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={ROUTES.patient.appointments}
            className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}
          >
            <CalendarCheck className="size-4" aria-hidden="true" />
            View My Appointments
          </Link>
          <Link
            href={buildDoctorProfileHref(doctor.id)}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "w-full sm:w-auto",
            )}
          >
            Back to doctor profile
          </Link>
        </div>
      </div>
    </section>
  );
}
