"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, type ComponentProps } from "react";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { markSignOutRedirect } from "@/lib/auth/redirect";
import { useAuth } from "@/providers/auth-provider";

type ButtonVariant = NonNullable<ComponentProps<typeof Button>["variant"]>;
type ButtonSize = NonNullable<ComponentProps<typeof Button>["size"]>;

export interface LogoutButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Visible text; defaults to "Sign out". */
  label?: string;
}

/**
 * Reusable sign-out control.
 *
 * Calls `useAuth().logout()`, which:
 * 1. sends `POST /auth/logout` when a token exists (stateless backend ack),
 * 2. ignores network/server failures, and
 * 3. always clears the in-memory access token and auth state in `finally`.
 *
 * It then replaces the current history entry with `/login`, so browser Back
 * returns to a guarded URL that redirects to `/login` again instead of showing
 * protected content. Duplicate clicks are ignored while the action is pending.
 */
export function LogoutButton({
  variant = "outline",
  size = "sm",
  className,
  label = "Sign out",
}: LogoutButtonProps) {
  const router = useRouter();
  const { logout, isLoggingOut } = useAuth();
  const pendingRef = useRef(false);

  const handleLogout = async () => {
    if (pendingRef.current) {
      return;
    }
    pendingRef.current = true;

    try {
      // Tell guards that the redirect triggered by this sign-out must land on
      // plain `/login` rather than `/login?next=<the page being left>`.
      markSignOutRedirect();

      // Provider clears local session in `finally` and never rejects.
      await logout();
      router.replace(ROUTES.auth.login);
      toast.success("Signed out", {
        description: "Your CareSync session has ended on this device.",
      });
    } catch {
      // Defensive: local state is already cleared by the provider; still leave
      // the protected area and tell the user the truth without leaking details.
      router.replace(ROUTES.auth.login);
      toast.error("Signed out on this device", {
        description: "We couldn't reach CareSync, but your local session was cleared.",
      });
    } finally {
      pendingRef.current = false;
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={() => void handleLogout()}
      disabled={isLoggingOut}
      aria-busy={isLoggingOut || undefined}
    >
      {isLoggingOut ? (
        <LoadingSpinner label="" size="sm" className="text-current" />
      ) : (
        <LogOut className="size-4" aria-hidden="true" />
      )}
      {isLoggingOut ? "Signing out…" : label}
    </Button>
  );
}
