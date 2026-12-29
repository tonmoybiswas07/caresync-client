import { Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface SpecializationBadgeProps {
  specialization?: string | null;
  className?: string;
}

/** Soft blue badge for a doctor's specialization. Falls back gracefully when empty. */
export function SpecializationBadge({ specialization, className }: SpecializationBadgeProps) {
  const label = specialization?.trim() || "General specialist";

  return (
    <Badge variant="secondary" className={cn("gap-1.5 px-2.5", className)}>
      <Stethoscope className="size-3.5" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </Badge>
  );
}
