"use client";

import { MotionConfig } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ROUTES } from "@/constants/routes";
import { buildLoginHref } from "@/lib/auth/redirect";
import { subscribeToSessionExpired } from "@/lib/auth/session";
import { AuthProvider } from "@/providers/auth-provider";

/**
 * Subscribes to session-expired events and performs the redirect. Kept in its
 * own Client Component behind `<Suspense>` because `usePathname()` reads URL
 * data that is unavailable while a dynamic route is being prerendered (Next.js
 * 16 Cache Components / instant navigation validation).
 */
function SessionExpiryRedirect() {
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

  return null;
}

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
 * `unauthenticated`, and `SessionExpiryRedirect` shows a toast and sends the
 * visitor to the login page (where the stored session-expired message is shown
 * inline). Login and registration requests use `skipAuth`, so wrong credentials
 * there never trigger this flow.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delay={200}>
        <AuthProvider>
          <Suspense fallback={null}>
            <SessionExpiryRedirect />
          </Suspense>
          {children}
          <Toaster position="top-right" closeButton />
        </AuthProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
