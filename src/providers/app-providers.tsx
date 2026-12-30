"use client";

import { MotionConfig } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ROUTES } from "@/constants/routes";
import { buildLoginHref } from "@/lib/auth/redirect";
import { subscribeToSessionExpired } from "@/lib/auth/session";
import { AuthProvider } from "@/providers/auth-provider";

/**
 * Global client-side providers:
 * - AuthProvider: real session/user state backed by the CareSync auth API
 *   (in-memory access token, no mock users).
 * - MotionConfig: respects the user's reduced-motion preference for Framer Motion.
 * - Toaster: Sonner global notifications.
 * - TooltipProvider: shared delay/timing for all tooltips.
 *
 * When an authenticated request receives `401`, the shared API client clears the
 * token and emits a session-expired event. `AuthProvider` switches to
 * `unauthenticated`, and this component shows a toast and sends the visitor to
 * the login page (where the stored session-expired message is shown inline).
 * Login and registration requests use `skipAuth`, so wrong credentials there
 * never trigger this flow.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    return subscribeToSessionExpired(() => {
      toast.error("Your session has expired", {
        description: "Please sign in again to continue.",
      });
      if (pathname !== ROUTES.auth.login) {
        // Keep a safe return path when the expired session was on a role
        // workspace page; other paths fall back to plain `/login`.
        const search = typeof window === "undefined" ? "" : window.location.search;
        router.replace(buildLoginHref(pathname ? `${pathname}${search}` : null));
      }
    });
  }, [pathname, router]);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delay={200}>
        <AuthProvider>
          {children}
          <Toaster position="top-right" closeButton />
        </AuthProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
