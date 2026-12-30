import { HeartPulse } from "lucide-react";
import { SiteLink } from "@/components/shared/site-link";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  /** Hide the wordmark when only the brand mark should be shown. */
  showWordmark?: boolean;
  /** Called when the logo is clicked (e.g. to close a mobile menu). */
  onNavigate?: () => void;
}

/**
 * CareSync brand mark linking to the public home page. Uses `SiteLink` so a
 * click while a homepage section fragment is active returns to the top in
 * place instead of leaving the page scrolled below the header.
 */
export function Logo({ className, showWordmark = true, onNavigate }: LogoProps) {
  return (
    <SiteLink
      href={ROUTES.home}
      aria-label="CareSync home"
      onClick={onNavigate ? () => onNavigate() : undefined}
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
    </SiteLink>
  );
}
