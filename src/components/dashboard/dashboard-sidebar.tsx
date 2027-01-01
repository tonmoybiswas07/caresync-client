"use client";

import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { Logo } from "@/components/shared/logo";
import { DASHBOARD_NAVIGATION, isNavItemActive } from "@/constants/navigation";
import { ROLE_META } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

export interface DashboardSidebarProps {
  role: UserRole;
  className?: string;
}

/**
 * Desktop dashboard sidebar (shown from the `lg` breakpoint). Navigation items
 * come from the centralized role configuration in `constants/navigation.ts`.
 * It is a presentation aid only — the CareSync API enforces authorization.
 */
export function DashboardSidebar({ role, className }: DashboardSidebarProps) {
  const pathname = usePathname();
  const meta = ROLE_META[role];
  const items = DASHBOARD_NAVIGATION[role];
  const showLogout = role === "patient";

  return (
    <aside
      className={cn(
        "hidden w-64 shrink-0 border-r border-border bg-card lg:block xl:w-72",
        className,
      )}
    >
      <div className="sticky top-0 flex h-dvh flex-col">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
          <Logo />
        </div>

        <div className="px-5 pt-5 pb-2">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {meta.portalName}
          </p>
        </div>

        <nav
          aria-label="Dashboard navigation"
          className="flex-1 overflow-y-auto px-3 py-2"
        >
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const active = !item.comingSoon && isNavItemActive(pathname, item);
              const Icon = item.icon;

              if (item.comingSoon) {
                return (
                  <li key={item.href}>
                    <div
                      aria-disabled="true"
                      title="Coming soon"
                      className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground/80"
                    >
                      <Icon
                        className="size-4.5 shrink-0 text-muted-foreground/70"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
                        Soon
                      </span>
                    </div>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                      active
                        ? "bg-primary-subtle text-primary-subtle-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary-strong"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "size-4.5 shrink-0",
                        active ? "text-primary-strong" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
            {showLogout ? (
              <li className="mt-2 border-t border-border pt-2">
                <LogoutButton
                  variant="ghost"
                  size="sm"
                  label="Logout"
                  className="h-10 w-full justify-start gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                />
              </li>
            ) : null}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-border px-5 py-4">
          <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
            Access control is enforced by the CareSync API.
          </p>
          <Link
            href={ROUTES.home}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to public site
          </Link>
        </div>
      </div>
    </aside>
  );
}
