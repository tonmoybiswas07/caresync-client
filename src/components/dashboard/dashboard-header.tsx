import type { ReactNode } from "react";
import { ROLE_META } from "@/constants/roles";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import { Breadcrumbs, type BreadcrumbItem } from "./breadcrumbs";
import { DashboardAccount, type DashboardUser } from "./dashboard-account";
import { MobileDashboardNavigation } from "./mobile-dashboard-navigation";

export type { DashboardUser };

export interface DashboardHeaderProps {
  role: UserRole;
  /** Trail shown from the `sm` breakpoint. Defaults to the workspace name. */
  breadcrumbs?: readonly BreadcrumbItem[];
  /** Optional page-level header actions (e.g. a primary Button). */
  actions?: ReactNode;
  /** Optional fallback account summary used only when no session user exists. */
  user?: DashboardUser | null;
  className?: string;
}

/**
 * Sticky dashboard top bar with mobile navigation trigger, breadcrumbs,
 * optional actions, the signed-in account summary and sign-out control.
 */
export function DashboardHeader({
  role,
  breadcrumbs,
  actions,
  user,
  className,
}: DashboardHeaderProps) {
  const meta = ROLE_META[role];
  const trail =
    breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : [{ label: meta.portalName }];

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:px-6 lg:px-8",
        className,
      )}
    >
      <MobileDashboardNavigation role={role} />

      <div className="hidden min-w-0 flex-1 sm:block">
        <Breadcrumbs items={trail} />
      </div>
      <p className="min-w-0 flex-1 truncate font-heading text-sm font-semibold tracking-tight text-foreground sm:hidden">
        {meta.portalName}
      </p>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        <DashboardAccount fallbackUser={user} />
      </div>
    </header>
  );
}
