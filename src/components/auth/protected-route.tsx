"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { buildLoginHref } from "@/lib/auth/redirect";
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
 * - Unauthenticated visitors are replaced onto `/login` with a validated
 *   `next` return path; protected children are never rendered first.
 * - Authenticated visitors render `children`.
 *
 * This guard is a navigation/UX layer. The CareSync API remains the security
 * boundary: every protected endpoint verifies the bearer token and role.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, isAuthenticated } = useAuth();
  const redirectStartedRef = useRef(false);

  useEffect(() => {
    if (status === "loading" || isAuthenticated) {
      redirectStartedRef.current = false;
      return;
    }

    if (redirectStartedRef.current) {
      return;
    }
    redirectStartedRef.current = true;

    // Preserve the full protected URL (path + query) so the visitor can return
    // after signing in. `buildLoginHref` rejects unsafe or non-workspace paths.
    const search = typeof window === "undefined" ? "" : window.location.search;
    router.replace(buildLoginHref(pathname ? `${pathname}${search}` : null));
  }, [status, isAuthenticated, pathname, router]);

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
