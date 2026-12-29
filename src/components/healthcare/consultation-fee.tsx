import { TYPOGRAPHY } from "@/constants/typography";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

const feeSizes = {
  sm: "text-sm font-semibold",
  md: "text-base font-semibold",
  lg: "text-xl font-bold",
} as const;

export interface ConsultationFeeProps {
  /** Fee amount from `consultationFee`. Missing or invalid values show a fallback. */
  amount?: number | null;
  /** ISO 4217 currency code. Defaults to BDT (the backend payment default). */
  currency?: string;
  size?: keyof typeof feeSizes;
  /** Show the "Consultation fee" caption above the amount. */
  showLabel?: boolean;
  className?: string;
}

/** Displays a doctor's consultation fee with a graceful "not listed" fallback. */
export function ConsultationFee({
  amount,
  currency,
  size = "md",
  showLabel = false,
  className,
}: ConsultationFeeProps) {
  const formatted = formatCurrency(amount, { currency });

  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      {showLabel ? <span className={TYPOGRAPHY.caption}>Consultation fee</span> : null}
      {formatted ? (
        <span className={cn("font-heading tracking-tight text-foreground tabular-nums", feeSizes[size])}>
          {formatted}
        </span>
      ) : (
        <span className={cn("font-medium text-muted-foreground", size === "lg" ? "text-base" : "text-sm")}>
          Fee not listed
        </span>
      )}
    </div>
  );
}
