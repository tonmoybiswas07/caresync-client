import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

const iconTones = {
  primary: "bg-primary-subtle text-primary-strong",
  secondary: "bg-secondary-subtle text-secondary",
  success: "bg-success-subtle text-success-strong",
  warning: "bg-warning-subtle text-warning-strong",
  danger: "bg-destructive-subtle text-destructive",
  neutral: "bg-muted text-muted-foreground",
} as const;

export type DashboardStatTone = keyof typeof iconTones;

export interface DashboardStatTrend {
  /** Short trend label, e.g. `+12%` or `3 new`. */
  label: string;
  direction: "up" | "down" | "flat";
  /** Override whether the trend is favorable. Defaults to `direction === "up"`. */
  positive?: boolean;
}

export interface DashboardStatCardProps {
  label: string;
  /** Metric value. `null`, `undefined` or an empty string renders an em dash. */
  value: ReactNode | null | undefined;
  icon?: LucideIcon;
  description?: string;
  trend?: DashboardStatTrend;
  tone?: DashboardStatTone;
  /** Optional link that makes the whole card navigable. */
  href?: string;
  className?: string;
}

const trendIcons = {
  up: TrendingUp,
  down: TrendingDown,
  flat: Minus,
} as const;

/**
 * Presentational KPI card for dashboards. Accepts any value node so callers
 * can pass numbers, formatted strings or a small badge; empty values show "—".
 */
export function DashboardStatCard({
  label,
  value,
  icon: Icon,
  description,
  trend,
  tone = "primary",
  href,
  className,
}: DashboardStatCardProps) {
  const hasValue = value !== null && value !== undefined && value !== "";
  const TrendIcon = trend ? trendIcons[trend.direction] : null;
  const isPositive = trend ? (trend.positive ?? trend.direction === "up") : false;
  const isNegative = trend ? trend.direction !== "flat" && !isPositive : false;

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg",
              iconTones[tone],
            )}
            aria-hidden="true"
          >
            <Icon className="size-5" />
          </span>
        ) : null}
      </div>

      <p className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
        {hasValue ? value : <span className="text-muted-foreground">—</span>}
      </p>

      {description || trend ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {trend && TrendIcon ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs font-semibold",
                isPositive && "text-success-subtle-foreground",
                isNegative && "text-destructive-subtle-foreground",
                !isPositive && !isNegative && "text-muted-foreground",
              )}
            >
              <TrendIcon className="size-3.5 shrink-0" aria-hidden="true" />
              {trend.label}
            </span>
          ) : null}
          {description ? <span className={TYPOGRAPHY.caption}>{description}</span> : null}
        </div>
      ) : null}
    </>
  );

  const cardClasses = cn(
    "flex h-full flex-col rounded-xl bg-card p-5 text-left shadow-card ring-1 ring-border",
    href && "transition-shadow group-hover:shadow-card-hover group-hover:ring-primary/30",
    className,
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className={cardClasses}>{content}</div>
      </Link>
    );
  }

  return <div className={cardClasses}>{content}</div>;
}
