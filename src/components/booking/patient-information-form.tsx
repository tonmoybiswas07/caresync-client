"use client";

import { UserRound } from "lucide-react";
import { useId, type FormEventHandler } from "react";
import { useWatch, type Control } from "react-hook-form";
import { FormTextarea } from "@/components/forms/form-textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TYPOGRAPHY } from "@/constants/typography";
import {
  BOOKING_TEXT_LIMITS,
  type BookingPatient,
  type PatientInformationFormValues,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

export interface PatientInformationFormProps {
  /** DOM id of the form; the Booking Summary confirm button targets it. */
  id?: string;
  control: Control<PatientInformationFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Read-only details derived from the authenticated session user. */
  patient: BookingPatient;
  /** Disables the editable fields while a booking request is in flight. */
  disabled?: boolean;
  className?: string;
}

const READ_ONLY_INPUT_CLASS =
  "cursor-default bg-muted/50 text-foreground focus-visible:border-input focus-visible:ring-0";

function CharacterCount({ current, limit }: { current: number; limit: number }) {
  const isOverLimit = current > limit;

  return (
    <p
      className={cn(
        "mt-1.5 text-right text-xs leading-5 tabular-nums",
        isOverLimit ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      {current} / {limit} characters
    </p>
  );
}

/**
 * Step 3 of the booking flow: patient details and visit context.
 *
 * - Patient name and email are read-only values taken from the authenticated
 *   session (`buildBookingPatient`); no phone number is collected by the backend,
 *   so "Not on file" is shown instead of inventing one.
 * - Only `reasonForVisit` (≤ 1000 characters) and `symptoms` (≤ 2000 characters)
 *   are editable, validated by React Hook Form + Zod using the shared
 *   `patientInformationSchema` that mirrors the backend rules.
 * - Patient id, doctor, date/time, slot and fee are never form inputs and are
 *   never sent to `POST /api/v1/appointments`.
 */
export function PatientInformationForm({
  id = "booking-form",
  control,
  onSubmit,
  patient,
  disabled = false,
  className,
}: PatientInformationFormProps) {
  const generatedId = useId();
  const nameId = `${generatedId}-patient-name`;
  const emailId = `${generatedId}-patient-email`;
  const phoneId = `${generatedId}-patient-phone`;
  const phoneDescriptionId = `${phoneId}-description`;

  const reasonValue = useWatch({ control, name: "reasonForVisit" });
  const symptomsValue = useWatch({ control, name: "symptoms" });
  const reasonLength = (reasonValue ?? "").trim().length;
  const symptomsLength = (symptomsValue ?? "").trim().length;
  const phoneMissing = !patient.phone;

  return (
    <section
      aria-labelledby="booking-patient-heading"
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
          <UserRound className="size-4.5" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className={TYPOGRAPHY.eyebrow}>Step 3</p>
          <h2 id="booking-patient-heading" className={TYPOGRAPHY.sectionTitle}>
            Patient information
          </h2>
          <p className={TYPOGRAPHY.supporting}>
            We&apos;ll book under your CareSync account. Add a short note for the doctor if you
            like.
          </p>
        </div>
      </div>

      <form id={id} onSubmit={onSubmit} noValidate className="mt-5 space-y-6">
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Patient details</h3>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              Read-only — taken from your signed-in CareSync account.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>Patient name</Label>
              <Input
                id={nameId}
                value={patient.name}
                readOnly
                aria-readonly="true"
                className={READ_ONLY_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={emailId}>Email address</Label>
              <Input
                id={emailId}
                type="email"
                value={patient.email}
                readOnly
                aria-readonly="true"
                className={cn(READ_ONLY_INPUT_CLASS, "break-all")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={phoneId}>Phone number</Label>
              <Input
                id={phoneId}
                value={patient.phone ?? "Not on file"}
                readOnly
                aria-readonly="true"
                aria-describedby={phoneDescriptionId}
                className={cn(READ_ONLY_INPUT_CLASS, phoneMissing && "text-muted-foreground")}
              />
              <p id={phoneDescriptionId} className={TYPOGRAPHY.caption}>
                Phone numbers aren&apos;t stored in CareSync patient accounts yet, so none is
                shared with this booking.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-border pt-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Visit details</h3>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              Optional. Share only what you&apos;re comfortable telling the doctor.
            </p>
          </div>

          <div>
            <FormTextarea
              control={control}
              name="reasonForVisit"
              label="Reason for visit"
              optional
              description="A short summary of why you're seeing the doctor."
              placeholder="e.g. Follow-up for ongoing headaches"
              rows={3}
              disabled={disabled}
            />
            <CharacterCount current={reasonLength} limit={BOOKING_TEXT_LIMITS.reasonForVisit} />
          </div>

          <div>
            <FormTextarea
              control={control}
              name="symptoms"
              label="Symptoms and additional notes"
              optional
              description="Anything else the doctor should know before your consultation."
              placeholder="e.g. Symptoms, how long you've had them, and any medication you're taking"
              rows={4}
              disabled={disabled}
            />
            <CharacterCount current={symptomsLength} limit={BOOKING_TEXT_LIMITS.symptoms} />
          </div>
        </div>
      </form>
    </section>
  );
}
