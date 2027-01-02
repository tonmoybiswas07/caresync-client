import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CalendarX2,
  Clock,
  CreditCard,
  MapPin,
  Stethoscope,
  Video,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/healthcare/appointment-status-badge";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { SpecializationBadge } from "@/components/healthcare/specialization-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CONSULTATION_MODE_LABELS } from "@/constants/appointment";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { buildDoctorProfileHref } from "@/lib/doctor-search";
import { formatDate, formatTimeRange, formatWeekday, humanizeEnum } from "@/lib/format";
import { canCancelAppointment } from "@/lib/patient-appointments";
import { cn } from "@/lib/utils";
import type { AppointmentRecord } from "@/types/appointment";
import type { PublicDoctorSummary } from "@/types/doctor";

export interface AppointmentDetailsViewProps {
  /** Appointment returned by `GET /api/v1/appointments/:id`. */
  appointment: AppointmentRecord;
  /** Public doctor profile resolved from `GET /api/v1/doctors/:id`, or `null` when unavailable. */
  doctor: PublicDoctorSummary | null;
  /** Clinic name resolved from the public doctor profile, when available. */
  clinicName: string | null;
  /** Opens the cancellation confirmation dialog. */
  onCancelRequest: () => void;
  className?: string;
}

function DetailItem({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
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
 * Presentational details view for one patient appointment.
 *
 * Every value comes from the backend appointment record and the public doctor
 * profile: the appointment reference, status, payment status, consultation fee,
 * date/time (UTC calendar date + 24-hour times converted for display), visit
 * notes and cancellation reason. "Cancel Appointment" is rendered only for
 * backend statuses that can still transition to `cancelled` (`pending`,
 * `confirmed`, `in_progress`); completed and cancelled appointments never show
 * it.
 */
export function AppointmentDetailsView({
  appointment,
  doctor,
  clinicName,
  onCancelRequest,
  className,
}: AppointmentDetailsViewProps) {
  const canCancel = canCancelAppointment(appointment);
  const doctorName = doctor?.name.trim() || null;
  const dateLabel =
    formatWeekday(appointment.appointmentDate) ??
    formatDate(appointment.appointmentDate) ??
    "Date to be confirmed";
  const timeLabel =
    formatTimeRange(appointment.startTime, appointment.endTime) ?? "Time to be confirmed";
  const modeLabel =
    CONSULTATION_MODE_LABELS[appointment.consultationMode] ??
    humanizeEnum(appointment.consultationMode);

  const reason = appointment.reasonForVisit?.trim() || null;
  const symptoms = appointment.symptoms?.trim() || null;
  const cancellationReason = appointment.cancellationReason?.trim() || null;
  const hasVisitNotes = Boolean(reason || symptoms || cancellationReason);

  const specialization = doctor?.specialization.trim() || null;
  const professionalTitle = doctor?.professionalTitle.trim() || null;
  const experienceLabel = doctor
    ? doctor.experienceYears > 0
      ? `${doctor.experienceYears} ${doctor.experienceYears === 1 ? "year" : "years"}`
      : "Not listed"
    : null;

  return (
    <article aria-labelledby="appointment-details-heading" className={cn("space-y-6", className)}>
      <div className="space-y-3">
        <Link
          href={ROUTES.patient.appointments}
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to My Appointments
        </Link>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <p className={TYPOGRAPHY.eyebrow}>Patient workspace</p>
            <h1 id="appointment-details-heading" className={TYPOGRAPHY.pageTitle}>
              Appointment details
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <AppointmentStatusBadge status={appointment.status} />
              <PaymentStatusBadge status={appointment.paymentStatus} />
            </div>
            <p className="text-sm text-muted-foreground">
              Appointment reference{" "}
              <span className="font-mono text-xs break-all text-foreground select-all">
                #{appointment.id}
              </span>
            </p>
          </div>

          {canCancel ? (
            <div className="flex shrink-0 flex-col items-start gap-1.5 lg:items-end">
              <Button
                type="button"
                variant="destructive-outline"
                size="lg"
                onClick={onCancelRequest}
              >
                <CalendarX2 className="size-4" aria-hidden="true" />
                Cancel Appointment
              </Button>
              <p className="max-w-xs text-xs leading-5 text-muted-foreground lg:text-right">
                Cancelling releases your slot for other patients and can&apos;t be undone.
              </p>
            </div>
          ) : (
            <p className="max-w-xs text-xs leading-5 text-muted-foreground lg:pt-2 lg:text-right">
              {appointment.status === "completed"
                ? "Completed appointments can no longer be cancelled."
                : "This appointment has already been cancelled."}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Appointment information</CardTitle>
              <CardDescription>
                Schedule, consultation, and payment details from CareSync.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <DetailItem icon={CalendarDays} label="Date">
                  {dateLabel}
                </DetailItem>

                <DetailItem icon={Clock} label="Time">
                  <span className="tabular-nums">{timeLabel}</span>
                </DetailItem>

                <DetailItem icon={Video} label="Consultation mode">
                  {modeLabel}
                </DetailItem>

                <DetailItem icon={Stethoscope} label="Appointment status">
                  <AppointmentStatusBadge status={appointment.status} />
                </DetailItem>

                <DetailItem icon={Wallet} label="Consultation fee">
                  <ConsultationFee amount={appointment.consultationFee} size="sm" />
                </DetailItem>

                <DetailItem icon={CreditCard} label="Payment status">
                  <PaymentStatusBadge status={appointment.paymentStatus} />
                </DetailItem>

                {clinicName ? (
                  <div className="sm:col-span-2">
                    <DetailItem icon={MapPin} label="Clinic">
                      {clinicName}
                    </DetailItem>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Visit details</CardTitle>
              <CardDescription>
                Information recorded when this appointment was booked.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {hasVisitNotes ? (
                <dl className="space-y-4">
                  {reason ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">Reason for visit</dt>
                      <dd className="mt-1 text-sm leading-6 break-words whitespace-pre-line text-foreground">
                        {reason}
                      </dd>
                    </div>
                  ) : null}
                  {symptoms ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">Symptoms</dt>
                      <dd className="mt-1 text-sm leading-6 break-words whitespace-pre-line text-foreground">
                        {symptoms}
                      </dd>
                    </div>
                  ) : null}
                  {cancellationReason ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">Cancellation reason</dt>
                      <dd className="mt-1 text-sm leading-6 break-words whitespace-pre-line text-foreground">
                        {cancellationReason}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : (
                <p className="text-sm leading-6 text-muted-foreground">
                  No additional visit notes were recorded for this appointment.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <aside aria-label="Doctor information" className="min-w-0">
          <Card>
            <CardHeader>
              <CardTitle>Doctor information</CardTitle>
              <CardDescription>Public profile details from CareSync.</CardDescription>
            </CardHeader>
            <CardContent>
              {doctor ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <DoctorAvatar name={doctorName ?? "Doctor"} src={doctor.profileImage} size="lg" />
                    <div className="min-w-0 space-y-1.5">
                      <p className="font-heading text-base leading-snug font-semibold tracking-tight break-words text-foreground">
                        {doctorName ?? "Doctor"}
                      </p>
                      {specialization ? (
                        <SpecializationBadge specialization={specialization} className="max-w-full" />
                      ) : null}
                      {professionalTitle ? (
                        <p className="text-xs leading-5 break-words text-muted-foreground">
                          {professionalTitle}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <dl className="space-y-3 border-t border-border pt-4 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-muted-foreground">Experience</dt>
                      <dd className="text-right font-medium text-foreground">{experienceLabel}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-muted-foreground">Current consultation fee</dt>
                      <dd className="text-right">
                        <ConsultationFee amount={doctor.consultationFee} size="sm" />
                      </dd>
                    </div>
                  </dl>

                  <Link
                    href={buildDoctorProfileHref(doctor.id)}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}
                  >
                    View doctor profile
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <EmptyState
                  icon={Stethoscope}
                  title="Doctor details unavailable"
                  description="We couldn't load this doctor's public profile. Your appointment information is still shown here."
                  className="px-0 py-4"
                />
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </article>
  );
}
