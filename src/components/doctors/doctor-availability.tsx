"use client";

import { CalendarDays, CalendarX2, Clock, MapPin, RotateCw } from "lucide-react";
import { useMemo } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { CONSULTATION_MODE_SHORT_LABELS } from "@/constants/appointment";
import { TYPOGRAPHY } from "@/constants/typography";
import type { DoctorAvailabilityDay } from "@/lib/doctor-details";
import { formatCurrency, formatTimeRange, formatWeekday, humanizeEnum } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import type { PublicDoctorClinicSummary } from "@/types/doctor";
import { DoctorAvailabilitySkeleton } from "./doctor-details-skeleton";

export interface DoctorAvailabilityProps {
  status: AsyncResourceStatus;
  /** Upcoming available slots already grouped by UTC day. */
  days: readonly DoctorAvailabilityDay[];
  /** Total upcoming available slots reported by the backend (`meta.total`). */
  totalAvailable: number;
  /** Active clinics from the doctor profile, used to label slot clinics. */
  clinics: readonly PublicDoctorClinicSummary[];
  /** Visitor-friendly error copy supplied by the data hook. */
  errorMessage: string | null;
  onRetry: () => void;
  className?: string;
}

/**
 * Presentational availability section for the doctor profile page.
 *
 * Renders only what the public slots API confirms: `"available"` upcoming
 * slots grouped by UTC calendar day. Slots are intentionally not clickable —
 * this page does not create appointments or mark slots as booked — and booked
 * or blocked slots are never shown. Day labels use the backend's UTC calendar
 * date and times are displayed exactly as published.
 */
export function DoctorAvailability({
  status,
  days,
  totalAvailable,
  clinics,
  errorMessage,
  onRetry,
  className,
}: DoctorAvailabilityProps) {
  const clinicNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const clinic of clinics) {
      map.set(clinic.id, clinic.name);
    }
    return map;
  }, [clinics]);

  if (status === "loading") {
    return (
      <div role="status" aria-live="polite" aria-busy="true" className={cn("w-full", className)}>
        <span className="sr-only">Loading availability</span>
        <DoctorAvailabilitySkeleton decorative />
      </div>
    );
  }

  const displayedCount = days.reduce((count, day) => count + day.slots.length, 0);
  const hasMoreThanShown = status === "success" && totalAvailable > displayedCount;

  return (
    <section
      id="doctor-availability"
      aria-labelledby="doctor-availability-heading"
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 id="doctor-availability-heading" className={TYPOGRAPHY.sectionTitle}>
            Availability
          </h2>
          <p className={TYPOGRAPHY.supporting}>
            Upcoming consultation slots published for online and in-person visits.
          </p>
        </div>

        {status === "success" && totalAvailable > 0 ? (
          <StatusBadge tone="success" dot>
            {totalAvailable} available {totalAvailable === 1 ? "slot" : "slots"}
          </StatusBadge>
        ) : null}
      </div>

      <div className="mt-5">
        {status === "error" ? (
          <ErrorState
            title="We couldn't load availability"
            description={
              errorMessage ??
              "Availability couldn't be loaded right now. Please try again in a moment."
            }
            action={
              <Button type="button" variant="outline" onClick={onRetry}>
                <RotateCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            }
            className="py-6"
          />
        ) : days.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title="No upcoming availability"
            description="This doctor has no published available consultation slots right now. Please check back later."
            className="py-6"
          />
        ) : (
          <div className="space-y-5">
            {hasMoreThanShown ? (
              <p className={TYPOGRAPHY.caption}>
                Showing the next {displayedCount} of {totalAvailable} available slots.
              </p>
            ) : null}

            {days.map((day) => {
              const dayLabel = formatWeekday(day.date) ?? day.date;

              return (
                <div key={day.date}>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CalendarDays
                      className="size-4 shrink-0 text-primary-strong"
                      aria-hidden="true"
                    />
                    {dayLabel}
                  </h3>

                  <ul className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                    {day.slots.map((slot) => {
                      const clinicName = slot.clinicId
                        ? clinicNames.get(slot.clinicId)
                        : undefined;
                      const timeLabel =
                        formatTimeRange(slot.startTime, slot.endTime) ??
                        `${slot.startTime} – ${slot.endTime}`;
                      const modeLabel =
                        CONSULTATION_MODE_SHORT_LABELS[slot.consultationMode] ??
                        humanizeEnum(slot.consultationMode);
                      const feeLabel = formatCurrency(slot.consultationFee);

                      return (
                        <li
                          key={slot.id}
                          className="rounded-xl border border-border bg-background/60 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground tabular-nums">
                              <Clock
                                className="size-4 shrink-0 text-primary-strong"
                                aria-hidden="true"
                              />
                              {timeLabel}
                            </p>
                            <Badge variant="secondary">{modeLabel}</Badge>
                          </div>

                          {clinicName || feeLabel ? (
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-muted-foreground">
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
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
