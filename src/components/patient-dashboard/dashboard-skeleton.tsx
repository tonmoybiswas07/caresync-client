import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Patient dashboard data skeleton: appointment statistics, quick actions and
 * the two-column appointments/profile area. Authentication verification itself
 * is handled by `RoleGuard`/`ProtectedRoute` before this component mounts.
 */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6 sm:gap-7">
      <span className="sr-only">Loading your dashboard…</span>

      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <LoadingSkeleton key={index} variant="stat" decorative />
        ))}
      </div>

      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-5 w-36 rounded-md" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-start gap-3 rounded-xl bg-card p-4 shadow-card ring-1 ring-border"
            >
              <Skeleton className="size-10 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="h-3.5 w-full rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div aria-hidden="true" className="flex min-w-0 flex-col gap-6">
          <div className="space-y-4">
            <Skeleton className="h-6 w-52 rounded-md" />
            <div className="grid gap-4 md:grid-cols-2">
              <LoadingSkeleton variant="card" decorative />
              <LoadingSkeleton variant="card" decorative />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-6 w-48 rounded-md" />
            <div className="rounded-xl bg-card p-5 shadow-card ring-1 ring-border">
              <LoadingSkeleton variant="list" count={4} decorative />
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="min-w-0">
          <LoadingSkeleton variant="card" decorative />
        </div>
      </div>
    </div>
  );
}
