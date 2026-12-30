import type { ReactNode } from "react";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export type SectionHeadingSize = "default" | "lg";

const headingSizes: Record<SectionHeadingSize, { title: string; description: string }> = {
  default: {
    title: TYPOGRAPHY.sectionTitle,
    description: TYPOGRAPHY.sectionDescription,
  },
  lg: {
    title: "font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl",
    description: "max-w-2xl text-base leading-7 text-muted-foreground",
  },
};

export interface SectionHeadingProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  /** Heading level. Defaults to `h2`. */
  as?: "h2" | "h3";
  /** `lg` uses a larger display heading for public landing sections. */
  size?: SectionHeadingSize;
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
  size = "default",
  id,
  className,
}: SectionHeadingProps) {
  const sizes = headingSizes[size];
  const titleClass = Heading === "h3" ? TYPOGRAPHY.cardTitle : sizes.title;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-2">
        {eyebrow ? <p className={TYPOGRAPHY.eyebrow}>{eyebrow}</p> : null}
        <Heading id={id} className={titleClass}>
          {title}
        </Heading>
        {description ? <p className={sizes.description}>{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
