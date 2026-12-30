"use client";

import { House, LayoutDashboard, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ROLE_META, isUserRole } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

/**
 * Access-denied panel. The "Back to dashboard" destination is chosen from the
 * authenticated user's backend-provided role, so a patient is never sent to an
 * admin or operator workspace. Guests are sent to `/login` to sign in.
 */
export function UnauthorizedPanel() {
  const { status, user } = useAuth();

  const role = user && isUserRole(user.role) ? user.role : null;
  const roleMeta = role ? ROLE_META[role] : null;
  const isResolving = status === "loading";
  const dashboardHref = roleMeta ? roleMeta.homePath : ROUTES.auth.login;

  const explanation = isResolving
    ? "We're checking your account. If this page belongs to a different workspace, you won't be able to open it with your current role."
    : roleMeta
      ? `You're signed in with the ${roleMeta.label} role, but this page belongs to a workspace your role can't access. CareSync keeps patient, operator, and administrator areas separate.`
      : "You don't have permission to view this page. Sign in with an account that has access to this workspace.";

  return (
    <section
      aria-labelledby="unauthorized-title"
      className="w-full max-w-xl rounded-2xl bg-card px-5 py-8 text-center shadow-card ring-1 ring-border sm:px-10 sm:py-12"
    >
      <div
        className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive-subtle text-destructive-strong ring-1 ring-destructive/15"
        aria-hidden="true"
      >
        <ShieldAlert className="size-7" />
      </div>

      <p className="mt-5 text-xs font-semibold tracking-wider text-destructive-strong uppercase">
        Error 403 · Restricted area
      </p>
      <h1
        id="unauthorized-title"
        className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
      >
        Access denied
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
        {explanation}
      </p>

      {roleMeta ? (
        <p className="mt-4 text-xs font-medium text-muted-foreground">
          Signed in as{" "}
          <span className="font-semibold text-foreground">{roleMeta.label}</span>
        </p>
      ) : null}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href={dashboardHref}
          className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}
        >
          <LayoutDashboard className="size-4" aria-hidden="true" />
          Back to dashboard
        </Link>
        <Link
          href={ROUTES.home}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}
        >
          <House className="size-4" aria-hidden="true" />
          Go home
        </Link>
      </div>

      <p className="mt-6 text-xs leading-5 text-muted-foreground">
        Every CareSync workspace is protected by role, and the API checks permissions on every
        request.
      </p>
    </section>
  );
}
