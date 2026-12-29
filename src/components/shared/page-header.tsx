import type { ReactNode } from "react";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: string;
  description?: string;
  /** Small accent label rendered above the title. */
  eyebrow?: string;
  /** Primary/secondary page actions, aligned to the end on desktop. */
  actions?: ReactNode;
  /** Optional breadcrumbs rendered above the heading. */
  breadcrumbs?: ReactNode;
  className?: string;
}

/** Standard page header: optional breadcrumbs, one h1, description and actions. */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  breadcrumbs,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-4", className)}>
      {breadcrumbs}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          {eyebrow ? <p className={TYPOGRAPHY.eyebrow}>{eyebrow}</p> : null}
          <h1 className={TYPOGRAPHY.pageTitle}>{title}</h1>
          {description ? <p className={TYPOGRAPHY.pageDescription}>{description}</p> : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
