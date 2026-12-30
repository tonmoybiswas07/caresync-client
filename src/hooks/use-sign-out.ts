"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { toast } from "sonner";
import { ROUTES } from "@/constants/routes";
import { markSignOutRedirect } from "@/lib/auth/redirect";
import { useAuth } from "@/providers/auth-provider";

export interface UseSignOutResult {
  signOut: () => Promise<void>;
  /** True while the sign-out request is pending. */
  isSigningOut: boolean;
}

/**
 * Shared sign-out flow used by `LogoutButton` and the navbar account menu.
 *
 * Calls `useAuth().logout()`, which sends `POST /auth/logout` when a token
 * exists, ignores network/server failures, and always clears the in-memory
 * token and auth state. It then replaces the current history entry with
 * `/login`, so browser Back returns to a guarded URL instead of protected
 * content. Duplicate triggers are ignored while the action is pending.
 */
export function useSignOut(): UseSignOutResult {
  const router = useRouter();
  const { logout, isLoggingOut } = useAuth();
  const pendingRef = useRef(false);

  const signOut = useCallback(async () => {
    if (pendingRef.current) {
      return;
    }
    pendingRef.current = true;

    try {
      // Tell guards that the redirect triggered by this sign-out must land on
      // plain `/login` rather than `/login?next=<the page being left>`.
      markSignOutRedirect();

      // Provider clears the local session in `finally` and never rejects.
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
  }, [logout, router]);

  return { signOut, isSigningOut: isLoggingOut };
}
