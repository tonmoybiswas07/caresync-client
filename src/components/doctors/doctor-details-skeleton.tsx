import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface DoctorDetailsSkeletonProps {
  className?: string;
}

export interface DoctorAvailabilitySkeletonProps {
  /** Render only the visual placeholder without its own status wrapper. */
  decorative?: boolean;
  className?: string;
}

/** Loading placeholder shaped like the availability card and its day groups. */
export function DoctorAvailabilitySkeleton({
  decorative = false,
  className,
}: DoctorAvailabilitySkeletonProps) {
  return (
    <div
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6",
        className,
      )}
    >
      <Skeleton className="h-6 w-36 rounded-md" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full rounded-md" />

      <div className="mt-5 space-y-5">
        {[0, 1].map((group) => (
          <div key={group} className="space-y-2.5">
            <Skeleton className="h-4 w-44 rounded-md" />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Route-level Suspense fallback and initial loading state for the doctor
 * profile page (`/doctors/[id]`). Mirrors the responsive two-column layout:
 * profile header, information cards and availability on the left, the booking
 * card on the right (below the profile cards on mobile).
 */
export function DoctorDetailsSkeleton({ className }: DoctorDetailsSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn("w-full", className)}
    >
      <span className="sr-only">Loading doctor profile</span>

      <div
        aria-hidden="true"
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
              <Skeleton className="size-20 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-3">
                <Skeleton className="h-8 w-3/4 max-w-sm rounded-md" />
                <Skeleton className="h-4 w-1/2 max-w-xs rounded-md" />
                <div className="flex flex-wrap items-center gap-2">
                  <Skeleton className="h-6 w-28 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <Skeleton className="h-4 w-32 rounded-md" />
              </div>
            </div>

            <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-3 sm:gap-5">
              {[0, 1, 2].map((item) => (
                <div key={item} className="space-y-2">
                  <Skeleton className="h-3.5 w-24 rounded-md" />
                  <Skeleton className="h-4 w-32 max-w-full rounded-md" />
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-2 border-t border-border pt-5">
              <Skeleton className="h-5 w-36 rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-11/12 rounded-md" />
              <Skeleton className="h-4 w-2/3 rounded-md" />
            </div>
          </div>

          <div className="space-y-6">
            {[0, 1].map((card) => (
              <div
                key={card}
                className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <Skeleton className="size-9 shrink-0 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-5 w-44 rounded-md" />
                    <Skeleton className="h-3.5 w-52 rounded-md" />
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-5/6 rounded-md" />
                  {card === 1 ? <Skeleton className="h-4 w-2/3 rounded-md" /> : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-20 rounded-md" />
                <Skeleton className="h-6 w-44 rounded-md" />
              </div>
              <Skeleton className="size-10 shrink-0 rounded-xl" />
            </div>
            <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4">
              <Skeleton className="h-5 w-40 rounded-md" />
              <div className="mt-2 flex flex-wrap gap-2">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <div className="mt-4 space-y-2 border-t border-border pt-3">
                <Skeleton className="h-3.5 w-24 rounded-md" />
                <Skeleton className="h-6 w-28 rounded-md" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Skeleton className="h-4 w-24 rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-3.5 w-2/3 rounded-md" />
            </div>
            <Skeleton className="mt-5 h-11 w-full rounded-lg" />
            <Skeleton className="mx-auto mt-3 h-3.5 w-56 max-w-full rounded-md" />
          </div>
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <DoctorAvailabilitySkeleton decorative />
        </div>
      </div>
    </div>
  );
}
