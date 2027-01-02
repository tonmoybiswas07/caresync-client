"use client";

import { CalendarX2, CircleAlert, TriangleAlert } from "lucide-react";
import { useRef, useState } from "react";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TYPOGRAPHY } from "@/constants/typography";
import { formatDate, formatTimeRange, formatWeekday } from "@/lib/format";
import {
  CANCELLATION_REASON_MAX_LENGTH,
  buildCancelAppointmentPayload,
  classifyCancellationError,
  getCancellationReasonError,
  type CancellationErrorInfo,
} from "@/lib/patient-appointments";
import { cn } from "@/lib/utils";
import { cancelAppointment } from "@/services/appointment.service";
import type { AppointmentRecord } from "@/types/appointment";

const REASON_FIELD_ID = "cancellation-reason";
const REASON_HELP_ID = "cancellation-reason-help";
const REASON_ERROR_ID = "cancellation-reason-error";

export interface CancelAppointmentDialogProps {
  /**
   * Controlled open state. The details page mounts this dialog only while it
   * is open, so every opening starts from a fresh, empty form with no stale
   * errors or submission locks.
   */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Appointment being cancelled (the details page only opens this for cancellable ones). */
  appointment: AppointmentRecord;
  /** Public doctor name for the confirmation copy, when available. */
  doctorName: string | null;
  /**
   * Called only after `PATCH /api/v1/appointments/:id/cancel` returns HTTP 200
   * with an appointment whose status is `cancelled`. Never called on errors.
   */
  onCancelled: (appointment: AppointmentRecord) => void;
  /**
   * Called for failures that should close the dialog (conflicts, missing or
   * unauthorized records, network/server errors, session expiry). Validation
   * and rate-limit errors stay inside the dialog instead.
   */
  onCancelFailure: (info: CancellationErrorInfo) => void;
}

/**
 * Confirmation dialog for cancelling an appointment.
 *
 * - Shows the real appointment (doctor, date, time) and notes that cancelling
 *   releases the slot and cannot be undone.
 * - Accepts an optional cancellation reason (trimmed, max 1000 characters, the
 *   backend's limit). Only `{ cancellationReason }` or `{}` is sent — never a
 *   status, patient id, or other field.
 * - Locks submission and dismissal while the request is in flight, so a
 *   double click or Escape/overlay click can never send a duplicate request.
 * - Success is reported only when the service resolves with a confirmed
 *   `cancelled` appointment; every other outcome is classified and handled.
 */
export function CancelAppointmentDialog({
  open,
  onOpenChange,
  appointment,
  doctorName,
  onCancelled,
  onCancelFailure,
}: CancelAppointmentDialogProps) {
  const [reason, setReason] = useState("");
  const [serverFieldError, setServerFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const trimmedLength = reason.trim().length;
  const limitError = getCancellationReasonError(reason);
  const fieldError = limitError ?? serverFieldError;
  const isBusy = isSubmitting;

  const doctorLabel = doctorName?.trim() || "your doctor";
  const dateLabel =
    formatWeekday(appointment.appointmentDate) ??
    formatDate(appointment.appointmentDate) ??
    "your scheduled date";
  const timeLabel =
    formatTimeRange(appointment.startTime, appointment.endTime) ?? "your scheduled time";

  const handleOpenChange = (nextOpen: boolean) => {
    // Keep the dialog open (and the request single) while cancellation is in
    // flight; overlay clicks and Escape route through this handler too.
    if (nextOpen === false && (submitLockRef.current || isSubmitting)) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleReasonChange = (value: string) => {
    setReason(value);
    if (serverFieldError) {
      setServerFieldError(null);
    }
    if (formError) {
      setFormError(null);
    }
  };

  const handleConfirm = async () => {
    if (submitLockRef.current) {
      return;
    }
    if (limitError) {
      setServerFieldError(limitError);
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setServerFieldError(null);
    setFormError(null);

    try {
      const updated = await cancelAppointment(
        appointment.id,
        buildCancelAppointmentPayload(reason),
      );
      // The service only resolves with a confirmed `cancelled` appointment.
      onCancelled(updated);
    } catch (error) {
      const info = classifyCancellationError(error);
      if (info.closeDialog) {
        onCancelFailure(info);
      } else {
        setServerFieldError(info.fieldError);
        setFormError(info.dialogError ?? info.message);
      }
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent size="default" className="sm:max-w-lg">
        <AlertDialogHeader className="place-items-start text-left">
          <div
            className="mb-1 flex size-11 items-center justify-center rounded-full bg-destructive-subtle text-destructive"
            aria-hidden="true"
          >
            <TriangleAlert className="size-5" />
          </div>
          <AlertDialogTitle className="text-lg">Cancel this appointment?</AlertDialogTitle>
          <AlertDialogDescription>
            This will cancel your appointment with {doctorLabel} on {dateLabel}, {timeLabel}. The
            slot is released for other patients and the cancellation can&apos;t be undone — you
            would need to book a new appointment.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <Label htmlFor={REASON_FIELD_ID}>
            Reason for cancellation{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id={REASON_FIELD_ID}
            name="cancellationReason"
            value={reason}
            onChange={(event) => handleReasonChange(event.target.value)}
            placeholder="Let the clinic know why you need to cancel (optional)."
            rows={4}
            readOnly={isBusy}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={cn(REASON_HELP_ID, fieldError && REASON_ERROR_ID)}
            className="resize-y"
          />
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <p id={REASON_HELP_ID} className={TYPOGRAPHY.caption}>
              Only this reason is sent with your cancellation request.
            </p>
            <p
              className={cn(
                TYPOGRAPHY.caption,
                "shrink-0 tabular-nums",
                limitError && "font-medium text-destructive",
              )}
              aria-live="polite"
            >
              {trimmedLength} / {CANCELLATION_REASON_MAX_LENGTH} characters
            </p>
          </div>
          {fieldError ? (
            <p id={REASON_ERROR_ID} role="alert" className={TYPOGRAPHY.error}>
              {fieldError}
            </p>
          ) : null}
        </div>

        {formError ? (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter>
          {/* Kept focusable via aria-disabled while busy: native `disabled`
              would drop keyboard focus to <body> and let Tab escape the modal. */}
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            aria-disabled={isBusy}
          >
            Keep Appointment
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleConfirm()}
            aria-disabled={isBusy || limitError !== null}
            aria-busy={isBusy}
          >
            {isBusy ? (
              <LoadingSpinner label="" size="sm" className="text-current" />
            ) : (
              <CalendarX2 className="size-4" aria-hidden="true" />
            )}
            {isBusy ? "Cancelling appointment…" : "Yes, cancel appointment"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
