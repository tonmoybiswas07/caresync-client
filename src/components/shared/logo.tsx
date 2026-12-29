import { HeartPulse } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  /** Hide the wordmark when only the brand mark should be shown. */
  showWordmark?: boolean;
}

/** CareSync brand mark linking to the public home page. */
export function Logo({ className, showWordmark = true }: LogoProps) {
  return (
    <Link
      href={ROUTES.home}
      aria-label="CareSync home"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-strong text-primary-foreground shadow-xs transition-colors group-hover:bg-primary-stronger"
        aria-hidden="true"
      >
        <HeartPulse className="size-5" />
      </span>
      {showWordmark ? (
        <span className="font-heading text-lg font-bold tracking-tight text-foreground">
          CareSync
        </span>
      ) : null}
    </Link>
  );
}
