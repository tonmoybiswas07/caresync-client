import { CalendarDays, Clock, FileText, MapPin, Video } from "lucide-react";
import type { ReactNode } from "react";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/healthcare/appointment-status-badge";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { Card } from "@/components/ui/card";
import {
  APPOINTMENT_PAYMENT_STATUS_META,
  CONSULTATION_MODE_LABELS,
} from "@/constants/appointment";
import { TYPOGRAPHY } from "@/constants/typography";
import { formatDate, formatTimeRange, humanizeEnum } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppointmentSummary } from "@/types/appointment";

export interface AppointmentCardProps {
  appointment: AppointmentSummary;
  /**
   * Whose view the card is rendered from. Patient view highlights the doctor;
   * operator and admin views highlight the patient.
   */
  perspective?: "patient" | "operator" | "admin";
  /** Optional actions rendered in the footer (e.g. Cancel or Reschedule). */
  actions?: ReactNode;
  /** Display the appointment reference id. */
  showId?: boolean;
  /** ISO 4217 currency code for the fee. Defaults to BDT. */
  currency?: string;
  className?: string;
}

/**
 * Presentational appointment card. It never fetches data, uses the backend
 * appointment status enums as-is and shows fallbacks for missing fields.
 */
export function AppointmentCard({
  appointment,
  perspective = "patient",
  actions,
  showId = false,
  currency,
  className,
}: AppointmentCardProps) {
  const isPatientView = perspective === "patient";
  const doctorName = appointment.doctorName?.trim();
  const patientName = appointment.patientName?.trim();
  const specialization = appointment.specialization?.trim();
  const clinicName = appointment.clinicName?.trim();
  const reason = appointment.reasonForVisit?.trim();

  const primaryName = isPatientView
    ? (doctorName || "Doctor not assigned")
    : (patientName || "Patient");
  const secondaryLine = isPatientView
    ? (specialization || null)
    : perspective === "admin" && doctorName
      ? `Doctor: ${doctorName}`
      : null;

  const dateLabel = formatDate(appointment.appointmentDate) ?? "Date to be confirmed";
  const timeLabel = formatTimeRange(appointment.startTime, appointment.endTime) ?? "Time to be confirmed";
  const modeLabel =
    CONSULTATION_MODE_LABELS[appointment.consultationMode] ??
    humanizeEnum(appointment.consultationMode ?? "");
  const hasPaymentStatus =
    appointment.paymentStatus !== undefined &&
    APPOINTMENT_PAYMENT_STATUS_META[appointment.paymentStatus] !== undefined;

  return (
    <Card className={cn("h-full gap-0 py-5", className)}>
      <div className="flex flex-1 flex-col gap-4 px-5">
        <div className="flex items-start gap-3">
          <DoctorAvatar
            name={primaryName}
            src={isPatientView ? appointment.doctorImage : null}
            size="md"
            className="mt-0.5"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
              <h3 className={cn(TYPOGRAPHY.cardTitle, "text-base leading-snug")}>{primaryName}</h3>
              <AppointmentStatusBadge status={appointment.status} />
            </div>
            {secondaryLine ? (
              <p className="mt-0.5 text-sm text-muted-foreground">{secondaryLine}</p>
            ) : null}
            {showId ? (
              <p className="mt-1 font-mono text-xs break-all text-muted-foreground">
                #{appointment.id}
              </p>
            ) : null}
          </div>
        </div>

        <dl className="grid gap-x-4 gap-y-3 rounded-lg bg-muted/50 p-3.5 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Date</dt>
              <dd className="font-medium text-foreground">{dateLabel}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Time</dt>
              <dd className="font-medium text-foreground">{timeLabel}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Video className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Consultation</dt>
              <dd className="font-medium text-foreground">{modeLabel}</dd>
            </div>
          </div>

          {clinicName ? (
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Clinic</dt>
                <dd className="font-medium text-foreground">{clinicName}</dd>
              </div>
            </div>
          ) : null}
        </dl>

        {hasPaymentStatus && appointment.paymentStatus ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Payment</span>
            <PaymentStatusBadge status={appointment.paymentStatus} />
          </div>
        ) : null}

        {reason ? (
          <div className="flex items-start gap-2.5">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Reason for visit</p>
              <p className="line-clamp-2 text-sm leading-relaxed text-foreground">{reason}</p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 pt-4">
        <ConsultationFee amount={appointment.consultationFee} currency={currency} showLabel />
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </Card>
  );
}
