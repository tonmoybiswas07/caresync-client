import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type LoadingSkeletonVariant = "text" | "card" | "list" | "stat" | "form";

export interface LoadingSkeletonProps {
  variant?: LoadingSkeletonVariant;
  /** Number of text lines or repeated list rows. */
  count?: number;
  /** Accessible description of what is loading. */
  label?: string;
  /**
   * Render only the visual placeholder, without `role="status"` or a label.
   * Use when a parent container already announces the loading state (for
   * example a grid of skeleton cards).
   */
  decorative?: boolean;
  className?: string;
}

const LINE_WIDTHS = ["w-full", "w-11/12", "w-2/3"] as const;

function SkeletonLine({ className }: { className?: string }) {
  return <Skeleton className={cn("h-4 rounded-md", className)} />;
}

/**
 * Composable loading placeholder for cards, lists, stats and forms.
 * Decorative shapes are hidden from assistive technology; the wrapper exposes
 * a single polite status message instead.
 */
export function LoadingSkeleton({
  variant = "text",
  count = 3,
  label = "Loading content",
  decorative = false,
  className,
}: LoadingSkeletonProps) {
  const rows = Math.max(1, Math.min(count, 6));

  const body = (
    <>
      {variant === "text" ? (
        <div className="space-y-2.5" aria-hidden="true">
          {Array.from({ length: rows }).map((_, index) => (
            <SkeletonLine key={index} className={LINE_WIDTHS[index % LINE_WIDTHS.length]} />
          ))}
        </div>
      ) : null}

      {variant === "card" ? (
        <div
          aria-hidden="true"
          className="space-y-4 rounded-xl bg-card p-5 shadow-card ring-1 ring-border"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <SkeletonLine className="w-1/2" />
              <SkeletonLine className="h-3.5 w-1/3" />
            </div>
          </div>
          <div className="space-y-2">
            <SkeletonLine className="w-full" />
            <SkeletonLine className="w-4/5" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        </div>
      ) : null}

      {variant === "list" ? (
        <div aria-hidden="true" className="divide-y divide-border">
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <SkeletonLine className="w-2/5" />
                <SkeletonLine className="h-3.5 w-3/5" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      ) : null}

      {variant === "stat" ? (
        <div
          aria-hidden="true"
          className="space-y-3 rounded-xl bg-card p-5 shadow-card ring-1 ring-border"
        >
          <div className="flex items-center justify-between">
            <SkeletonLine className="h-3.5 w-24" />
            <Skeleton className="size-10 rounded-lg" />
          </div>
          <Skeleton className="h-8 w-28 rounded-md" />
          <SkeletonLine className="h-3.5 w-2/5" />
        </div>
      ) : null}

      {variant === "form" ? (
        <div aria-hidden="true" className="space-y-5">
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="space-y-2">
              <SkeletonLine className="h-3.5 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : null}
    </>
  );

  if (decorative) {
    return (
      <div aria-hidden="true" className={cn("w-full", className)}>
        {body}
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className={cn("w-full", className)}>
      <span className="sr-only">{label}</span>
      {body}
    </div>
  );
}
