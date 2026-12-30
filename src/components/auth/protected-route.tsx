"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { resolveGuardLoginHref } from "@/lib/auth/redirect";
import { useAuth } from "@/providers/auth-provider";
import { AuthLoading } from "./auth-loading";

export interface ProtectedRouteProps {
  children: ReactNode;
}

/**
 * Client-side authentication gate for protected layouts.
 *
 * - While the provider is restoring/validating a session, only `AuthLoading`
 *   is rendered.
 * - Unauthenticated visitors are replaced onto `/login`; protected children
 *   are never rendered first.
 * - After an explicit sign-out the destination is plain `/login`. Otherwise a
 *   validated return path (`/login?next=…`) is preserved so the visitor can
 *   resume the protected page they asked for after signing in.
 *
 * The redirect is re-evaluated every time the guard becomes active. Next.js
 * may keep previously visited route trees hidden and reveal them again on
 * client-side navigation, so the guard must never latch a "redirect already
 * sent" flag across activations.
 *
 * This guard is a navigation/UX layer. The CareSync API remains the security
 * boundary: every protected endpoint verifies the bearer token and role.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, isAuthenticated } = useAuth();
  const shouldRedirect = status !== "loading" && !isAuthenticated;

  useEffect(() => {
    if (!shouldRedirect) {
      return;
    }

    // Preserve the full protected URL (path + query) so the visitor can return
    // after signing in. Unsafe or non-workspace paths are dropped, and an
    // explicit sign-out consumes a one-shot marker to land on plain `/login`.
    const search = typeof window === "undefined" ? "" : window.location.search;
    const currentPath = pathname ? `${pathname}${search}` : null;
    router.replace(resolveGuardLoginHref(currentPath));
  }, [shouldRedirect, pathname, router]);

  if (status === "loading") {
    return (
      <AuthLoading
        title="Verifying your session…"
        description="Please wait while CareSync confirms your sign-in."
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthLoading
        title="Redirecting to sign in…"
        description="Sign in to continue to your CareSync workspace."
      />
    );
  }

  return <>{children}</>;
}
