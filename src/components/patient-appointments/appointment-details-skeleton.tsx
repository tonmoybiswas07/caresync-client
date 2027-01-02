import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface AppointmentDetailsSkeletonProps {
  className?: string;
}

/**
 * Route-level Suspense fallback and initial loading state for
 * `/patient/appointments/[id]`. Mirrors the loaded layout: header with title,
 * badges and action, the two information cards, and the doctor aside. Purely
 * decorative placeholders inside a single polite status region.
 */
export function AppointmentDetailsSkeleton({ className }: AppointmentDetailsSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn("w-full", className)}
    >
      <span className="sr-only">Loading appointment details…</span>

      <div aria-hidden="true" className="space-y-6">
        {/* Header */}
        <div className="space-y-3">
          <Skeleton className="h-4 w-44 rounded-md" />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <Skeleton className="h-3 w-28 rounded-md" />
              <Skeleton className="h-8 w-64 max-w-full rounded-md" />
              <div className="flex gap-2 pt-0.5">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-4 w-72 max-w-full rounded-md" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-11 w-48 rounded-lg" />
              <Skeleton className="h-3.5 w-56 max-w-full rounded-md" />
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* Appointment information */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-52 rounded-md" />
                <Skeleton className="h-4 w-72 max-w-full rounded-md" />
              </div>
              <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="flex items-start gap-2.5">
                    <Skeleton className="size-4 shrink-0 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-20 rounded-md" />
                      <Skeleton className="h-4 w-32 max-w-full rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Visit details */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-card">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-32 rounded-md" />
                <Skeleton className="h-4 w-64 max-w-full rounded-md" />
              </div>
              <div className="mt-5 space-y-2.5">
                <Skeleton className="h-3.5 w-24 rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-4/5 rounded-md" />
              </div>
            </div>
          </div>

          {/* Doctor information */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-4 w-48 max-w-full rounded-md" />
            </div>
            <div className="mt-5 flex items-start gap-3">
              <Skeleton className="size-16 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-32 max-w-full rounded-md" />
                <Skeleton className="h-6 w-28 rounded-full" />
                <Skeleton className="h-3.5 w-36 max-w-full rounded-md" />
              </div>
            </div>
            <div className="mt-4 space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-4 w-16 rounded-md" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-36 rounded-md" />
                <Skeleton className="h-4 w-20 rounded-md" />
              </div>
            </div>
            <Skeleton className="mt-4 h-9 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
