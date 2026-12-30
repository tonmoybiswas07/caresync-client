import { HeartPulse } from "lucide-react";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { cn } from "@/lib/utils";

export interface AuthLoadingProps {
  /** Short status heading announced while authentication is checked. */
  title?: string;
  /** Supporting copy explaining why the visitor is waiting. */
  description?: string;
  className?: string;
}

/**
 * Full-page loading state used while CareSync verifies a session or resolves a
 * redirect in a route guard. It replaces protected content, so guarded pages
 * never render (even briefly) before authentication and role checks pass.
 */
export function AuthLoading({
  title = "Verifying your session…",
  description = "Please wait while CareSync confirms your sign-in.",
  className,
}: AuthLoadingProps) {
  return (
    <main
      id="main-content"
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-dvh items-center justify-center bg-background px-4 py-16",
        className,
      )}
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <div
          className="flex size-12 items-center justify-center rounded-2xl bg-primary-strong text-primary-foreground shadow-sm"
          aria-hidden="true"
        >
          <HeartPulse className="size-6" />
        </div>

        <div className="space-y-1.5">
          <p className="font-heading text-lg font-semibold tracking-tight text-foreground">
            {title}
          </p>
          <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        </div>

        <LoadingSpinner label="" />
      </div>
    </main>
  );
}
