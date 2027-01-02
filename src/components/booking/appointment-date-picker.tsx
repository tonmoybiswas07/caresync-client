"use client";

import {
  CalendarDays,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TYPOGRAPHY } from "@/constants/typography";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import {
  buildUtcMonthGrid,
  formatUtcLongDateLabel,
  formatUtcMonthLabel,
  isPastUtcDateKey,
  monthKeyFromDateKey,
  shiftMonthKey,
  todayUtcKey,
  type AvailableBookingDate,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const CALENDAR_PLACEHOLDER_DAYS = Array.from({ length: 35 }, (_, index) => index);

export interface AppointmentDatePickerProps {
  /** Backend-confirmed dates (UTC calendar days) that have published slots. */
  dates: readonly AvailableBookingDate[];
  /** Selected date key (`YYYY-MM-DD`), or `null` when none is chosen. */
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  status: AsyncResourceStatus;
  /** Visitor-friendly error copy supplied by the availability resource. */
  errorMessage?: string | null;
  onRetry?: () => void;
  className?: string;
}

function DatePickerSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading available dates…</span>
      <div aria-hidden="true">
        <div className="flex items-center justify-between">
          <Skeleton className="size-10 rounded-lg" />
          <Skeleton className="h-5 w-36 rounded-md" />
          <Skeleton className="size-10 rounded-lg" />
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {WEEKDAY_LABELS.map((label) => (
            <Skeleton key={label} className="mx-auto h-3.5 w-7 rounded-md" />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {CALENDAR_PLACEHOLDER_DAYS.map((day) => (
            <Skeleton key={day} className="h-10 w-full rounded-lg sm:h-11" />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Month calendar backed only by backend-confirmed availability.
 *
 * - Navigable from the current UTC month up to the month of the latest
 *   available date (never before today).
 * - Available days are selectable buttons (`aria-pressed` reflects selection).
 * - Past days and days without published slots are rendered as disabled
 *   buttons, so unavailable dates can never be chosen.
 */
function DateCalendar({
  dates,
  selectedDate,
  onSelectDate,
}: {
  dates: readonly AvailableBookingDate[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}) {
  const todayKey = todayUtcKey();
  const currentMonth = monthKeyFromDateKey(todayKey) ?? todayKey.slice(0, 7);
  const latestDateKey = dates.reduce(
    (latest, item) => (item.date > latest ? item.date : latest),
    todayKey,
  );
  const maxMonth = monthKeyFromDateKey(latestDateKey) ?? currentMonth;
  const minMonth = currentMonth <= maxMonth ? currentMonth : maxMonth;

  const [visibleMonth, setVisibleMonth] = useState(() => {
    const selectedMonth = selectedDate ? monthKeyFromDateKey(selectedDate) : null;
    if (selectedMonth) {
      return selectedMonth;
    }
    return monthKeyFromDateKey(dates[0]?.date ?? todayKey) ?? currentMonth;
  });

  const clampedMonth =
    visibleMonth < minMonth ? minMonth : visibleMonth > maxMonth ? maxMonth : visibleMonth;

  const slotsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of dates) {
      map.set(item.date, item.slotCount);
    }
    return map;
  }, [dates]);

  const cells = useMemo(() => buildUtcMonthGrid(clampedMonth), [clampedMonth]);
  const monthLabel = formatUtcMonthLabel(clampedMonth);
  const canGoPrevious = clampedMonth > minMonth;
  const canGoNext = clampedMonth < maxMonth;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setVisibleMonth(shiftMonthKey(clampedMonth, -1))}
          disabled={!canGoPrevious}
          aria-label="Show previous month"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>
        <h3
          aria-live="polite"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          {monthLabel}
        </h3>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setVisibleMonth(shiftMonthKey(clampedMonth, 1))}
          disabled={!canGoNext}
          aria-label="Show next month"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div
        aria-hidden="true"
        className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted-foreground"
      >
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <ul className="mt-1.5 grid grid-cols-7 gap-1.5" aria-label={`Available dates in ${monthLabel}`}>
        {cells.map((cell, index) => {
          if (!cell) {
            return <li key={`blank-${index}`} aria-hidden="true" />;
          }

          const slotCount = slotsByDate.get(cell.dateKey) ?? 0;
          const isAvailable = slotCount > 0;
          const isSelected = isAvailable && cell.dateKey === selectedDate;
          const isPast = isPastUtcDateKey(cell.dateKey, todayKey);
          const dateLabel = formatUtcLongDateLabel(cell.dateKey);
          const accessibleLabel = isAvailable
            ? `${dateLabel}, ${slotCount} available ${slotCount === 1 ? "slot" : "slots"}`
            : isPast
              ? `${dateLabel}, past date`
              : `${dateLabel}, no available slots`;

          return (
            <li key={cell.dateKey} className="min-w-0">
              <button
                type="button"
                disabled={!isAvailable}
                aria-pressed={isAvailable ? isSelected : undefined}
                aria-label={accessibleLabel}
                onClick={() => onSelectDate(cell.dateKey)}
                className={cn(
                  "flex h-10 w-full flex-col items-center justify-center rounded-lg border text-sm leading-none font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:h-11",
                  isAvailable
                    ? isSelected
                      ? "border-primary-strong bg-primary-strong text-primary-foreground shadow-xs"
                      : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-primary-subtle"
                    : "cursor-not-allowed border-transparent bg-muted/40 text-muted-foreground/60",
                )}
              >
                <span>{cell.dayOfMonth}</span>
                {isAvailable ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1 size-1.5 rounded-full",
                      isSelected ? "bg-primary-foreground" : "bg-primary",
                    )}
                  />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-col gap-1.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p className={TYPOGRAPHY.caption}>
          <span
            aria-hidden="true"
            className="mr-1.5 inline-block size-1.5 rounded-full bg-primary align-middle"
          />
          Dates with published slots. Past and unavailable dates are disabled.
        </p>
        <p className="text-sm leading-6 text-muted-foreground">
          {selectedDate ? (
            <>
              Selected:{" "}
              <span className="font-medium text-foreground">
                {formatUtcLongDateLabel(selectedDate)}
              </span>
            </>
          ) : (
            "Select a date to see times."
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * Step 1 of the booking flow: choose a UTC calendar day that the backend
 * confirms has at least one published available slot. No dates are generated
 * or hardcoded on the client.
 */
export function AppointmentDatePicker({
  dates,
  selectedDate,
  onSelectDate,
  status,
  errorMessage,
  onRetry,
  className,
}: AppointmentDatePickerProps) {
  return (
    <section
      aria-labelledby="booking-date-heading"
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
          <CalendarDays className="size-4.5" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className={TYPOGRAPHY.eyebrow}>Step 1</p>
          <h2 id="booking-date-heading" className={TYPOGRAPHY.sectionTitle}>
            Select a date
          </h2>
          <p className={TYPOGRAPHY.supporting}>
            Only dates with published, available time slots can be chosen.
          </p>
        </div>
      </div>

      <div className="mt-5">
        {status === "loading" ? <DatePickerSkeleton /> : null}

        {status === "error" ? (
          <ErrorState
            title="We couldn't load available dates"
            description={
              errorMessage ??
              "This doctor's availability couldn't be loaded right now. Please try again in a moment."
            }
            action={
              onRetry ? (
                <Button type="button" variant="outline" onClick={onRetry}>
                  <RotateCw className="size-4" aria-hidden="true" />
                  Try again
                </Button>
              ) : undefined
            }
            className="py-6"
          />
        ) : null}

        {status === "success" && dates.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title="No available dates"
            description="This doctor has no published availability right now. Please check back later or choose another verified specialist."
            className="py-6"
          />
        ) : null}

        {status === "success" && dates.length > 0 ? (
          <DateCalendar dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} />
        ) : null}
      </div>
    </section>
  );
}
