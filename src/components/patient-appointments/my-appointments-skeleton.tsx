import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface MyAppointmentsPageSkeletonProps {
  className?: string;
}

/**
 * Route-level Suspense fallback and initial loading state for
 * `/patient/appointments`. Mirrors the loaded layout: page header, the two
 * upcoming appointment cards, and the history filter + list. Purely
 * decorative placeholders inside a single polite status region.
 */
export function MyAppointmentsPageSkeleton({ className }: MyAppointmentsPageSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn("flex w-full flex-col gap-6 sm:gap-7", className)}
    >
      <span className="sr-only">Loading your appointments…</span>

      <div aria-hidden="true" className="flex flex-col gap-6 sm:gap-7">
        {/* Page header */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7">
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-32 rounded-md" />
            <Skeleton className="h-8 w-60 max-w-full rounded-md" />
            <Skeleton className="h-4 w-full max-w-xl rounded-md" />
            <Skeleton className="h-4 w-4/5 max-w-md rounded-md" />
          </div>
          <Skeleton className="mt-5 h-11 w-36 rounded-lg" />
        </div>

        {/* Upcoming appointments */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-56 rounded-md" />
            <Skeleton className="h-4 w-80 max-w-full rounded-md" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <LoadingSkeleton variant="card" decorative />
            <LoadingSkeleton variant="card" decorative />
          </div>
        </div>

        {/* Appointment history */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-48 rounded-md" />
            <Skeleton className="h-4 w-96 max-w-full rounded-md" />
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-24 rounded-full" />
            ))}
          </div>
          <div className="rounded-xl bg-card p-5 shadow-card ring-1 ring-border">
            <LoadingSkeleton variant="list" count={5} decorative />
          </div>
          <Skeleton className="mx-auto h-9 w-64 max-w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
