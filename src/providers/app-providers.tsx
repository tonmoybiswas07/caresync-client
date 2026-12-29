"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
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
 * Session-expired events from the API client are surfaced as a toast. When the
 * auth feature adds a `/login` page, this is also where the redirect belongs.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    return subscribeToSessionExpired(() => {
      toast.error("Your session has expired", {
        description: "Please sign in again to continue.",
      });
    });
  }, []);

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
