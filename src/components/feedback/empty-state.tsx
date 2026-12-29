import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Optional call-to-action, e.g. a Button or Link. */
  action?: ReactNode;
  className?: string;
}

/** Reusable empty state for sections with nothing to show yet. */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl px-4 py-8 text-center",
        className,
      )}
    >
      <div
        className="flex size-11 items-center justify-center rounded-full bg-primary-subtle text-primary-strong"
        aria-hidden="true"
      >
        <Icon className="size-5" />
      </div>
      <div className="max-w-sm space-y-1">
        <p className={TYPOGRAPHY.cardTitle}>{title}</p>
        {description ? <p className={TYPOGRAPHY.supporting}>{description}</p> : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
