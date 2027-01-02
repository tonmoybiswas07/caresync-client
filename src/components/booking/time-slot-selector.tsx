"use client";

import {
  CalendarClock,
  CircleCheck,
  Clock,
  MapPin,
  RotateCw,
} from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CONSULTATION_MODE_SHORT_LABELS } from "@/constants/appointment";
import { TYPOGRAPHY } from "@/constants/typography";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import { formatUtcLongDateLabel } from "@/lib/booking";
import { formatCurrency, formatTimeRange, humanizeEnum } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PublicDoctorClinicSummary } from "@/types/doctor";
import type { PublicDoctorSlot } from "@/types/slot";

const SLOT_PLACEHOLDER_COUNT = 4;

export interface TimeSlotSelectorProps {
  /** Selected UTC date key, or `null` before a date has been chosen. */
  selectedDate: string | null;
  status: AsyncResourceStatus;
  /** Slots returned by the backend for `selectedDate`, sorted chronologically. */
  slots: readonly PublicDoctorSlot[];
  selectedSlotId: string | null;
  onSelectSlot: (slot: PublicDoctorSlot) => void;
  onRetry: () => void;
  /** Visitor-friendly error copy supplied by the slot resource. */
  errorMessage?: string | null;
  /** Active clinics from the doctor profile, used to label slot clinics. */
  clinics?: readonly PublicDoctorClinicSummary[];
  /** `false` when the day's slot list was only partially loaded. */
  complete?: boolean;
  className?: string;
}

function TimeSlotsSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading available times…</span>
      <div aria-hidden="true" className="grid gap-2.5 sm:grid-cols-2">
        {Array.from({ length: SLOT_PLACEHOLDER_COUNT }, (_, index) => (
          <Skeleton key={index} className="h-[4.5rem] w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/**
 * Step 2 of the booking flow: choose one published time slot for the selected
 * date.
 *
 * - Slots come only from `GET /api/v1/doctors/:doctorId/slots?date=…`; nothing
 *   is generated on the client.
 * - Only slots whose backend status is `"available"` can be selected; any
 *   other status is rendered disabled and labelled "Unavailable".
 * - Each option is a native button with `aria-pressed` so selection is exposed
 *   to assistive technology and works with keyboard and pointer input.
 */
export function TimeSlotSelector({
  selectedDate,
  status,
  slots,
  selectedSlotId,
  onSelectSlot,
  onRetry,
  errorMessage,
  clinics = [],
  complete = true,
  className,
}: TimeSlotSelectorProps) {
  const clinicNames = new Map<string, string>();
  for (const clinic of clinics) {
    clinicNames.set(clinic.id, clinic.name);
  }

  const selectedDateLabel = selectedDate ? formatUtcLongDateLabel(selectedDate) : null;

  return (
    <section
      aria-labelledby="booking-time-heading"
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
          <Clock className="size-4.5" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className={TYPOGRAPHY.eyebrow}>Step 2</p>
          <h2 id="booking-time-heading" className={TYPOGRAPHY.sectionTitle}>
            Select a time
          </h2>
          <p className={TYPOGRAPHY.supporting}>
            {selectedDateLabel
              ? `Available times for ${selectedDateLabel}. Times are shown as published by the clinic.`
              : "Available times for your chosen date. Times are shown as published by the clinic."}
          </p>
        </div>
      </div>

      <div className="mt-5">
        {selectedDate === null ? (
          <div className="flex items-start gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-4">
            <CalendarClock
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm leading-6 text-muted-foreground">
              Choose an available date first to see this doctor&apos;s published time slots.
            </p>
          </div>
        ) : null}

        {selectedDate !== null && status === "loading" ? <TimeSlotsSkeleton /> : null}

        {selectedDate !== null && status === "error" ? (
          <ErrorState
            title="We couldn't load time slots"
            description={
              errorMessage ??
              "The available times for this date couldn't be loaded. Please try again."
            }
            action={
              <Button type="button" variant="outline" onClick={onRetry}>
                <RotateCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            }
            className="py-6"
          />
        ) : null}

        {selectedDate !== null && status === "success" && slots.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-dashed border-border bg-muted/30 p-4"
          >
            <p className="font-heading text-sm font-semibold tracking-tight text-foreground">
              No available times on this date
            </p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Every published slot for {selectedDateLabel ?? "this date"} is already taken or no
              longer open. Choose another date to see other times.
            </p>
          </div>
        ) : null}

        {selectedDate !== null && status === "success" && slots.length > 0 ? (
          <div className="space-y-3">
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {slots.map((slot) => {
                const isAvailable = slot.status === "available";
                const isSelected = isAvailable && slot.id === selectedSlotId;
                const timeLabel =
                  formatTimeRange(slot.startTime, slot.endTime) ??
                  `${slot.startTime} – ${slot.endTime}`;
                const modeLabel =
                  CONSULTATION_MODE_SHORT_LABELS[slot.consultationMode] ??
                  humanizeEnum(slot.consultationMode);
                const clinicName = slot.clinicId ? clinicNames.get(slot.clinicId) : undefined;
                const feeLabel = formatCurrency(slot.consultationFee);

                return (
                  <li key={slot.id} className="min-w-0">
                    <button
                      type="button"
                      disabled={!isAvailable}
                      aria-pressed={isAvailable ? isSelected : undefined}
                      onClick={() => onSelectSlot(slot)}
                      className={cn(
                        "flex w-full flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                        isAvailable
                          ? isSelected
                            ? "border-primary-strong bg-primary-subtle ring-2 ring-primary/30"
                            : "border-border bg-background hover:border-primary/50 hover:bg-muted/40"
                          : "cursor-not-allowed border-border bg-muted/40 opacity-60",
                      )}
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums",
                            isSelected ? "text-primary-strong" : "text-foreground",
                          )}
                        >
                          <Clock
                            className="size-4 shrink-0 text-primary-strong"
                            aria-hidden="true"
                          />
                          {timeLabel}
                        </span>
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-strong">
                            <CircleCheck className="size-4" aria-hidden="true" />
                            Selected
                          </span>
                        ) : !isAvailable ? (
                          <Badge variant="outline">Unavailable</Badge>
                        ) : null}
                      </span>

                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-5 text-muted-foreground">
                        <Badge variant="secondary" className="h-5 px-2 text-[0.6875rem]">
                          {modeLabel}
                        </Badge>
                        {clinicName ? (
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <MapPin
                              className="size-3.5 shrink-0 text-primary-strong"
                              aria-hidden="true"
                            />
                            <span className="truncate">{clinicName}</span>
                          </span>
                        ) : null}
                        {feeLabel ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="sr-only">Consultation fee:</span>
                            {feeLabel}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {!complete ? (
              <p className={TYPOGRAPHY.caption}>
                Some times for this date may not be listed. Use Try again or pick another date if
                you don&apos;t see a suitable time.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
