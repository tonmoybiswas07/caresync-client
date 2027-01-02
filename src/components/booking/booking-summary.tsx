"use client";

import { CalendarCheck, ClipboardList } from "lucide-react";
import { useId, type ReactNode } from "react";
import { SubmitButton } from "@/components/forms/submit-button";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { TYPOGRAPHY } from "@/constants/typography";
import { CONSULTATION_MODE_LABELS } from "@/constants/appointment";
import { formatUtcLongDateLabel, type BookingPatient } from "@/lib/booking";
import { formatTimeRange, humanizeEnum } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PublicDoctorSummary } from "@/types/doctor";
import type { PublicDoctorSlot } from "@/types/slot";

export interface BookingSummaryProps {
  doctor: PublicDoctorSummary;
  /** Selected UTC date key (`YYYY-MM-DD`), or `null`. */
  selectedDate: string | null;
  /** The exact available slot derived from the latest backend response. */
  selectedSlot: PublicDoctorSlot | null;
  /** Clinic name resolved from the doctor's active clinics for the selected slot. */
  clinicName?: string | null;
  /** Session-derived patient details shown for review. */
  patient: BookingPatient;
  /** Id of the `<form>` submitted by the Confirm button (`form` attribute). */
  formId: string;
  /** True only when a date, an available slot and valid form values exist. */
  canConfirm: boolean;
  isSubmitting: boolean;
  /** Explains why Confirm is disabled; hidden while `canConfirm` is true. */
  disabledReason?: string | null;
  className?: string;
}

function SummaryRow({
  label,
  children,
  emphasis = false,
}: {
  label: string;
  children: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt
        className={cn(
          "shrink-0",
          emphasis ? "text-sm font-semibold text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
      </dt>
      <dd className="min-w-0 text-right text-sm text-foreground">{children}</dd>
    </div>
  );
}

function NotSelected() {
  return <span className="text-muted-foreground">Not selected</span>;
}

/**
 * Sticky review card for the booking flow.
 *
 * Summarises the doctor, chosen date/time, visit mode, patient details and
 * consultation fee before the patient confirms. The fee comes from the selected
 * slot once one is chosen (the slot fee is what the backend copies onto the
 * appointment); before that, the doctor's listed fee is shown explicitly as the
 * starting fee. The Confirm button lives outside the `<form>` and submits it
 * through the HTML `form` attribute, so it can sit in this sidebar on desktop
 * and below the form on mobile.
 */
export function BookingSummary({
  doctor,
  selectedDate,
  selectedSlot,
  clinicName,
  patient,
  formId,
  canConfirm,
  isSubmitting,
  disabledReason,
  className,
}: BookingSummaryProps) {
  const hintId = useId();
  const doctorName = doctor.name.trim() || "Doctor";
  const specialty = doctor.specialization.trim();
  const modeLabel = selectedSlot
    ? CONSULTATION_MODE_LABELS[selectedSlot.consultationMode] ??
      humanizeEnum(selectedSlot.consultationMode)
    : null;
  const timeLabel = selectedSlot
    ? formatTimeRange(selectedSlot.startTime, selectedSlot.endTime) ??
      `${selectedSlot.startTime} – ${selectedSlot.endTime}`
    : null;
  const fee = selectedSlot ? selectedSlot.consultationFee : doctor.consultationFee;
  const hint =
    !canConfirm && disabledReason
      ? disabledReason
      : "No payment is collected on this page. You'll receive an appointment reference once booking succeeds.";

  return (
    <section
      aria-labelledby="booking-summary-heading"
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary-strong"
          aria-hidden="true"
        >
          <ClipboardList className="size-4.5" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <h2 id="booking-summary-heading" className={TYPOGRAPHY.sectionTitle}>
            Booking summary
          </h2>
          <p className={TYPOGRAPHY.supporting}>
            Review your appointment details before confirming.
          </p>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-border border-y border-border text-sm">
        <SummaryRow label="Doctor">
          <p className="font-medium break-words text-foreground">{doctorName}</p>
          {specialty ? (
            <p className="text-xs leading-5 text-muted-foreground">{specialty}</p>
          ) : null}
        </SummaryRow>

        <SummaryRow label="Date">
          {selectedDate ? (
            <span className="font-medium">{formatUtcLongDateLabel(selectedDate)}</span>
          ) : (
            <NotSelected />
          )}
        </SummaryRow>

        <SummaryRow label="Time">
          {timeLabel ? <span className="font-medium tabular-nums">{timeLabel}</span> : <NotSelected />}
        </SummaryRow>

        <SummaryRow label="Consultation">
          {selectedSlot ? (
            <>
              <p className="font-medium">{modeLabel}</p>
              {clinicName ? (
                <p className="text-xs leading-5 text-muted-foreground">{clinicName}</p>
              ) : null}
            </>
          ) : (
            <NotSelected />
          )}
        </SummaryRow>

        <SummaryRow label="Patient">
          <p className="font-medium break-words text-foreground">{patient.name}</p>
          <p className="text-xs leading-5 break-all text-muted-foreground">{patient.email}</p>
          <p className="text-xs leading-5 text-muted-foreground">
            {patient.phone ?? "Phone not on file"}
          </p>
        </SummaryRow>
      </dl>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Consultation fee</p>
          <p className={cn(TYPOGRAPHY.caption, "mt-0.5")}>
            {selectedSlot
              ? "Fee for your selected time slot."
              : "Doctor's listed fee. Your exact fee is shown once you choose a time slot."}
          </p>
        </div>
        <ConsultationFee amount={fee} size="lg" className="shrink-0 items-end" />
      </div>

      <div className="mt-5 space-y-2">
        <SubmitButton
          type="submit"
          form={formId}
          size="lg"
          className="h-12 w-full"
          loading={isSubmitting}
          loadingText="Booking appointment…"
          disabled={!canConfirm}
          aria-describedby={hintId}
        >
          <CalendarCheck className="size-4" aria-hidden="true" />
          Confirm Appointment
        </SubmitButton>
        <p id={hintId} className={cn(TYPOGRAPHY.caption, "text-center")}>
          {hint}
        </p>
      </div>
    </section>
  );
}
