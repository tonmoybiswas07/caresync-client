"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { isUserRole } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/providers/auth-provider";
import type { UserRole } from "@/types/auth";
import { AuthLoading } from "./auth-loading";
import { ProtectedRoute } from "./protected-route";

export interface RoleGuardProps {
  /** Backend role values allowed to view this subtree. */
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

function RoleCheck({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { role, isAuthenticated } = useAuth();
  const hasAccess = isAuthenticated && isUserRole(role) && allowedRoles.includes(role);

  // Re-evaluated whenever the role check fails. No one-shot ref is kept:
  // Next.js can reveal a previously hidden route tree again on client-side
  // navigation, and that visit must be redirected too.
  useEffect(() => {
    if (!hasAccess) {
      router.replace(ROUTES.unauthorized);
    }
  }, [hasAccess, router]);

  if (!hasAccess) {
    return (
      <AuthLoading
        title="Checking your access…"
        description="This page belongs to a different CareSync workspace. Redirecting…"
      />
    );
  }

  return <>{children}</>;
}

/**
 * Client-side role gate for a role workspace. Requires an authenticated session
 * (via `ProtectedRoute`) whose backend-provided role is in `allowedRoles`.
 * Authenticated users with a different role are sent to `/unauthorized`.
 *
 * This is not a substitute for backend authorization: the API's `authenticate`
 * and `authorize(...roles)` middleware remain the enforcement boundary.
 */
export function RoleGuard(props: RoleGuardProps) {
  return (
    <ProtectedRoute>
      <RoleCheck {...props} />
    </ProtectedRoute>
  );
}
