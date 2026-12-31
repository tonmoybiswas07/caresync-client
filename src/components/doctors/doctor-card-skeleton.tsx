import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface DoctorCardSkeletonProps {
  /** Render only the visual placeholder (hidden from assistive technology). */
  decorative?: boolean;
  className?: string;
}

/**
 * Loading placeholder shaped like `DoctorCard`: avatar, name, title, badges,
 * qualification, meta row, fee and actions. Keeps the grid stable while the
 * doctor directory fetches a page.
 */
export function DoctorCardSkeleton({
  decorative = false,
  className,
}: DoctorCardSkeletonProps) {
  return (
    <div
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border",
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3.5">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3 rounded-md" />
            <Skeleton className="h-4 w-1/2 rounded-md" />
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
        </div>

        <Skeleton className="h-4 w-3/4 rounded-md" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-4 w-5/6 rounded-md" />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-4 w-32 rounded-md" />
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded-md" />
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export interface DoctorResultsSkeletonProps {
  /** Number of placeholder cards. */
  count?: number;
  className?: string;
}

/** Announced grid of doctor card skeletons used while results load. */
export function DoctorResultsSkeleton({ count = 6, className }: DoctorResultsSkeletonProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading doctors</span>
      <div
        aria-hidden="true"
        className={cn("grid gap-5 sm:grid-cols-2", className)}
      >
        {Array.from({ length: count }).map((_, index) => (
          <DoctorCardSkeleton key={index} decorative />
        ))}
      </div>
    </div>
  );
}

/**
 * Route-level Suspense fallback for `/doctors` while the URL-aware directory
 * hydrates. Mirrors the search bar, desktop filter sidebar and results grid so
 * the first render does not jump when the real controls appear.
 */
export function DoctorDirectorySkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading doctor directory</span>

      <div aria-hidden="true" className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-6 w-64 rounded-md" />
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Skeleton className="h-11 flex-1 rounded-lg" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-28 rounded-lg" />
            <Skeleton className="h-11 w-32 rounded-lg" />
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="mt-8 grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="hidden rounded-2xl border border-border bg-card p-5 shadow-card lg:block">
          <Skeleton className="h-6 w-24 rounded-md" />
          <div className="mt-6 space-y-6">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-24 rounded-md" />
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            <Skeleton className="h-10 flex-1 rounded-lg" />
            <Skeleton className="h-10 flex-1 rounded-lg" />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-6 w-36 rounded-md" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-24 rounded-lg lg:hidden" />
              <Skeleton className="h-10 w-40 rounded-lg" />
            </div>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <DoctorCardSkeleton key={index} decorative />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
