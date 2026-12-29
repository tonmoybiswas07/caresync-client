import type { ReactNode } from "react";
import { ResponsiveContainer, type ResponsiveContainerSize } from "@/components/shared/responsive-container";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import type { BreadcrumbItem } from "./breadcrumbs";
import { DashboardHeader, type DashboardUser } from "./dashboard-header";
import { DashboardSidebar } from "./dashboard-sidebar";

export interface DashboardLayoutProps {
  /** Workspace role. Selects the centralized navigation configuration. */
  role: UserRole;
  children: ReactNode;
  /** Optional breadcrumb trail; defaults to the workspace name. */
  breadcrumbs?: readonly BreadcrumbItem[];
  /** Optional header actions. */
  actions?: ReactNode;
  /** Optional authenticated user summary. Omit until real session data exists. */
  user?: DashboardUser | null;
  /** Content width preset. Defaults to `wide`. */
  containerSize?: ResponsiveContainerSize;
  className?: string;
}

/**
 * Shared chrome for the patient, operator and admin workspaces:
 * - desktop sidebar from `lg` (1024px), mobile Sheet navigation below it
 * - sticky header with breadcrumbs, optional actions and user summary
 * - single `main` landmark with responsive gutters
 *
 * This component renders navigation only. It performs no authentication and
 * enforces no authorization — the CareSync API protects every request.
 */
export function DashboardLayout({
  role,
  children,
  breadcrumbs,
  actions,
  user,
  containerSize = "wide",
  className,
}: DashboardLayoutProps) {
  return (
    <div className="flex min-h-dvh bg-background">
      <DashboardSidebar role={role} />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader role={role} breadcrumbs={breadcrumbs} actions={actions} user={user} />
        <main id="main-content" className="flex-1">
          <ResponsiveContainer size={containerSize} className={cn("py-6 sm:py-8", className)}>
            {children}
          </ResponsiveContainer>
        </main>
      </div>
    </div>
  );
}
