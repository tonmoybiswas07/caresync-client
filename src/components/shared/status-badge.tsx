import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types/ui";

const toneClasses: Record<StatusTone, string> = {
  primary: "border-primary/25 bg-primary-subtle text-primary-subtle-foreground",
  info: "border-secondary/25 bg-secondary-subtle text-secondary-subtle-foreground",
  success: "border-success/25 bg-success-subtle text-success-subtle-foreground",
  warning: "border-warning/30 bg-warning-subtle text-warning-subtle-foreground",
  danger: "border-destructive/25 bg-destructive-subtle text-destructive-subtle-foreground",
  neutral: "border-border bg-neutral-subtle text-neutral-subtle-foreground",
};

const dotClasses: Record<StatusTone, string> = {
  primary: "bg-primary",
  info: "bg-secondary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  neutral: "bg-muted-foreground",
};

export interface StatusBadgeProps {
  tone?: StatusTone;
  children: ReactNode;
  icon?: LucideIcon;
  /** Show a small leading status dot instead of an icon. */
  dot?: boolean;
  className?: string;
}

/**
 * Semantic status pill. Used for appointment, payment and verification states;
 * tones map to the design system's subtle feedback colors.
 */
export function StatusBadge({
  tone = "neutral",
  children,
  icon: Icon,
  dot = false,
  className,
}: StatusBadgeProps) {
  return (
    <span
      data-tone={tone}
      className={cn(
        "inline-flex h-6 w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {Icon ? (
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      ) : dot ? (
        <span className={cn("size-1.5 shrink-0 rounded-full", dotClasses[tone])} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
