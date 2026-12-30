"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { ROUTES } from "@/constants/routes";
import { isUserRole } from "@/constants/roles";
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
  const redirectStartedRef = useRef(false);

  // `role` comes from the backend user (or `null`), and is validated at runtime
  // before being compared with the allowed role list.
  const hasAccess =
    isAuthenticated && isUserRole(role) && allowedRoles.includes(role);

  useEffect(() => {
    if (hasAccess) {
      redirectStartedRef.current = false;
      return;
    }

    if (redirectStartedRef.current) {
      return;
    }
    redirectStartedRef.current = true;
    router.replace(ROUTES.unauthorized);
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
