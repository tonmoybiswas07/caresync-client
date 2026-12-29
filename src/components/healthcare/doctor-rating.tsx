import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const starSizes = {
  sm: "size-3.5",
  md: "size-4",
} as const;

export interface DoctorRatingProps {
  /** Average rating from 0 to 5 (`averageRating` in the API). */
  rating?: number | null;
  /** Number of reviews (`totalReviews` in the API). */
  totalReviews?: number | null;
  size?: keyof typeof starSizes;
  /** Hide the numeric value and review count, leaving only the stars. */
  starsOnly?: boolean;
  className?: string;
}

/**
 * Star rating with an accessible label. Missing ratings or zero reviews render
 * a clear "No reviews yet" state instead of empty stars.
 */
export function DoctorRating({
  rating,
  totalReviews,
  size = "sm",
  starsOnly = false,
  className,
}: DoctorRatingProps) {
  const hasReviews = typeof totalReviews === "number" ? totalReviews > 0 : undefined;
  const numericRating = typeof rating === "number" && Number.isFinite(rating) ? rating : 0;
  const hasRating = numericRating > 0;
  const showStars = hasRating && hasReviews !== false;

  if (!showStars) {
    return (
      <p className={cn("text-xs leading-5 text-muted-foreground", className)}>No reviews yet</p>
    );
  }

  const clamped = Math.min(5, Math.max(0, numericRating));
  const percent = (clamped / 5) * 100;
  const formatted = clamped.toFixed(1);
  const reviewLabel =
    typeof totalReviews === "number"
      ? `${totalReviews} ${totalReviews === 1 ? "review" : "reviews"}`
      : null;
  const accessibleLabel = reviewLabel
    ? `Rated ${formatted} out of 5 from ${reviewLabel}`
    : `Rated ${formatted} out of 5`;

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <span role="img" aria-label={accessibleLabel} className="relative inline-flex shrink-0">
        <span className="flex gap-0.5 text-slate-300" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              className={cn(starSizes[size], "shrink-0 fill-current text-slate-300")}
            />
          ))}
        </span>
        <span
          className="pointer-events-none absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden"
          style={{ width: `${percent}%` }}
          aria-hidden="true"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              className={cn(starSizes[size], "shrink-0 fill-current text-warning-strong")}
            />
          ))}
        </span>
      </span>

      {!starsOnly ? (
        // The star graphic's label already announces the rating and review
        // count, so the visible text is hidden to avoid a duplicate reading.
        <span aria-hidden="true" className="text-xs leading-5 text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">{formatted}</span>
          {reviewLabel ? (
            <>
              {" "}
              <span aria-hidden="true">·</span> {reviewLabel}
            </>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
