import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const CALENDAR_PLACEHOLDER_DAYS = Array.from({ length: 35 }, (_, index) => index);
const WEEKDAY_PLACEHOLDER_COUNT = 7;
const SLOT_PLACEHOLDER_COUNT = 4;
const SUMMARY_ROW_COUNT = 5;

export interface BookingSkeletonProps {
  className?: string;
}

function CardShell({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">{children}</div>
  );
}

function SectionHeaderSkeleton() {
  return (
    <div className="flex items-start gap-3">
      <Skeleton className="size-9 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-3 w-12 rounded-md" />
        <Skeleton className="h-5 w-40 max-w-full rounded-md" />
        <Skeleton className="h-4 w-3/4 max-w-sm rounded-md" />
      </div>
    </div>
  );
}

/**
 * Route-level Suspense fallback and initial loading state for the patient
 * booking page (`/patient/book-appointment/[doctorId]`).
 *
 * Mirrors the loaded layout: page header, the left column (doctor summary,
 * date picker, time slots, patient form) and the sticky booking summary on the
 * right. On mobile everything stacks in a single column. Purely decorative
 * placeholders inside a polite status region.
 */
export function BookingSkeleton({ className }: BookingSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn("w-full", className)}
    >
      <span className="sr-only">Loading appointment booking</span>

      <div aria-hidden="true" className="space-y-6">
        <div className="space-y-2.5">
          <Skeleton className="h-3.5 w-36 rounded-md" />
          <Skeleton className="h-8 w-64 max-w-full rounded-md" />
          <Skeleton className="h-4 w-full max-w-xl rounded-md" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            {/* Doctor summary */}
            <CardShell>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
                <Skeleton className="size-16 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <Skeleton className="h-3.5 w-24 rounded-md" />
                  <Skeleton className="h-6 w-52 max-w-full rounded-md" />
                  <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-6 w-28 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                </div>
              </div>
              <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-24 rounded-md" />
                  <Skeleton className="h-4 w-44 max-w-full rounded-md" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-28 rounded-md" />
                  <Skeleton className="h-6 w-24 rounded-md" />
                </div>
              </div>
            </CardShell>

            {/* Date picker */}
            <CardShell>
              <SectionHeaderSkeleton />
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <Skeleton className="size-10 rounded-lg" />
                  <Skeleton className="h-5 w-36 rounded-md" />
                  <Skeleton className="size-10 rounded-lg" />
                </div>
                <div className="mt-4 grid grid-cols-7 gap-1.5">
                  {Array.from({ length: WEEKDAY_PLACEHOLDER_COUNT }, (_, index) => (
                    <Skeleton key={index} className="mx-auto h-3.5 w-7 rounded-md" />
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-7 gap-1.5">
                  {CALENDAR_PLACEHOLDER_DAYS.map((day) => (
                    <Skeleton key={day} className="h-10 w-full rounded-lg sm:h-11" />
                  ))}
                </div>
                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
                  <Skeleton className="h-3.5 w-64 max-w-full rounded-md" />
                  <Skeleton className="h-4 w-40 rounded-md" />
                </div>
              </div>
            </CardShell>

            {/* Time slots */}
            <CardShell>
              <SectionHeaderSkeleton />
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {Array.from({ length: SLOT_PLACEHOLDER_COUNT }, (_, index) => (
                  <Skeleton key={index} className="h-[4.5rem] w-full rounded-xl" />
                ))}
              </div>
            </CardShell>

            {/* Patient information form */}
            <CardShell>
              <SectionHeaderSkeleton />
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-24 rounded-md" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-28 rounded-md" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Skeleton className="h-3.5 w-28 rounded-md" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-3.5 w-2/3 rounded-md" />
                </div>
              </div>
              <div className="mt-5 space-y-4 border-t border-border pt-5">
                {[0, 1].map((field) => (
                  <div key={field} className="space-y-2">
                    <Skeleton className="h-3.5 w-32 rounded-md" />
                    <Skeleton className="h-3.5 w-2/3 rounded-md" />
                    <Skeleton className={field === 0 ? "h-20 w-full rounded-lg" : "h-24 w-full rounded-lg"} />
                  </div>
                ))}
              </div>
            </CardShell>
          </div>

          {/* Booking summary */}
          <div className="min-w-0 lg:col-start-2 lg:row-start-1">
            <CardShell>
              <SectionHeaderSkeleton />
              <div className="mt-5 space-y-3 border-y border-border py-3">
                {Array.from({ length: SUMMARY_ROW_COUNT }, (_, index) => (
                  <div key={index} className="flex items-center justify-between gap-4">
                    <Skeleton className="h-4 w-16 rounded-md" />
                    <Skeleton className="h-4 w-28 rounded-md" />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="h-6 w-24 rounded-md" />
              </div>
              <Skeleton className="mt-5 h-12 w-full rounded-lg" />
              <Skeleton className="mx-auto mt-3 h-3.5 w-56 max-w-full rounded-md" />
            </CardShell>
          </div>
        </div>
      </div>
    </div>
  );
}
