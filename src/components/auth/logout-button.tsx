"use client";

import { LogOut } from "lucide-react";
import type { ComponentProps } from "react";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-sign-out";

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
 * Reusable sign-out control. The shared flow lives in `useSignOut()`, which
 * signs out through the auth provider, replaces history with `/login`, and
 * ignores duplicate clicks while pending.
 */
export function LogoutButton({
  variant = "outline",
  size = "sm",
  className,
  label = "Sign out",
}: LogoutButtonProps) {
  const { signOut, isSigningOut } = useSignOut();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={() => void signOut()}
      disabled={isSigningOut}
      aria-busy={isSigningOut || undefined}
    >
      {isSigningOut ? (
        <LoadingSpinner label="" size="sm" className="text-current" />
      ) : (
        <LogOut className="size-4" aria-hidden="true" />
      )}
      {isSigningOut ? "Signing out…" : label}
    </Button>
  );
}
