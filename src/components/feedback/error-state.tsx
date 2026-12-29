import { CircleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  /** Optional recovery action, e.g. a retry Button or a Link home. */
  action?: ReactNode;
  className?: string;
}

/** Reusable error state with an optional recovery action. */
export function ErrorState({
  title = "Something went wrong",
  description = "An unexpected error occurred. Please try again.",
  icon: Icon = CircleAlert,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl px-4 py-8 text-center",
        className,
      )}
    >
      <div
        className="flex size-11 items-center justify-center rounded-full bg-destructive-subtle text-destructive"
        aria-hidden="true"
      >
        <Icon className="size-5" />
      </div>
      <div className="max-w-md space-y-1.5">
        <p className={TYPOGRAPHY.cardTitle}>{title}</p>
        {description ? <p className={TYPOGRAPHY.supporting}>{description}</p> : null}
      </div>
      {action ? <div className="pt-1.5">{action}</div> : null}
    </div>
  );
}
