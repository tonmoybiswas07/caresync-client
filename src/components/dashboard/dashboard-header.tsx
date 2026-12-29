import { UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ROLE_META } from "@/constants/roles";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import { Breadcrumbs, type BreadcrumbItem } from "./breadcrumbs";
import { MobileDashboardNavigation } from "./mobile-dashboard-navigation";

/** Optional account summary rendered in the header. No placeholder user is shown when absent. */
export interface DashboardUser {
  name: string;
  email?: string | null;
  image?: string | null;
}

export interface DashboardHeaderProps {
  role: UserRole;
  /** Trail shown from the `sm` breakpoint. Defaults to the workspace name. */
  breadcrumbs?: readonly BreadcrumbItem[];
  /** Optional page-level header actions (e.g. a primary Button). */
  actions?: ReactNode;
  /** Authenticated user summary. Omit until real session data is available. */
  user?: DashboardUser | null;
  className?: string;
}

/**
 * Sticky dashboard top bar with mobile navigation trigger, breadcrumbs and
 * optional actions / account summary.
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
  const userName = user?.name?.trim();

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

        {user ? (
          <div className="flex items-center gap-2.5 border-l border-border pl-2 sm:pl-3">
            <Avatar className="size-9">
              {user.image ? <AvatarImage src={user.image} alt="" /> : null}
              <AvatarFallback>
                {getInitials(userName) || <UserRound className="size-4" />}
              </AvatarFallback>
            </Avatar>
            <div className="hidden min-w-0 leading-tight md:block">
              <p className="max-w-40 truncate text-sm font-medium text-foreground">
                {userName || "Account"}
              </p>
              {user.email ? (
                <p className="max-w-40 truncate text-xs text-muted-foreground">{user.email}</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
