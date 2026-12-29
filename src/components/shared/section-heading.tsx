import type { ReactNode } from "react";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  /** Heading level. Defaults to `h2`. */
  as?: "h2" | "h3";
  id?: string;
  className?: string;
}

/** Heading block for a page section, with optional actions aligned to the end. */
export function SectionHeading({
  title,
  description,
  eyebrow,
  actions,
  as: Heading = "h2",
  id,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? <p className={TYPOGRAPHY.eyebrow}>{eyebrow}</p> : null}
        <Heading
          id={id}
          className={Heading === "h2" ? TYPOGRAPHY.sectionTitle : TYPOGRAPHY.cardTitle}
        >
          {title}
        </Heading>
        {description ? <p className={TYPOGRAPHY.sectionDescription}>{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
