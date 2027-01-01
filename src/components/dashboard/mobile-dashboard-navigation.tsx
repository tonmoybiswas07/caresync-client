"use client";

import { ArrowLeft, Menu, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "@/components/auth/logout-button";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { DASHBOARD_NAVIGATION, isNavItemActive } from "@/constants/navigation";
import { ROLE_META } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";

export interface MobileDashboardNavigationProps {
  role: UserRole;
  className?: string;
}

/**
 * Mobile/tablet dashboard navigation: a left-side Sheet menu shown below the
 * `lg` breakpoint, driven by the same role configuration as the sidebar.
 */
export function MobileDashboardNavigation({
  role,
  className,
}: MobileDashboardNavigationProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const meta = ROLE_META[role];
  const items = DASHBOARD_NAVIGATION[role];
  const showLogout = role === "patient";

  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className={cn("lg:hidden", className)}
            aria-label="Open dashboard menu"
          />
        }
      >
        <Menu className="size-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(19rem,85vw)] sm:max-w-xs">
        <SheetHeader className="border-b border-border text-left">
          <SheetTitle className="sr-only">{meta.portalName} navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Links to every section of the {meta.portalName.toLowerCase()}.
          </SheetDescription>
          <Logo />
        </SheetHeader>

        <nav
          aria-label="Dashboard navigation"
          className="flex-1 overflow-y-auto px-3 py-1"
        >
          <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {meta.portalName}
          </p>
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
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                      active
                        ? "bg-primary-subtle text-primary-subtle-foreground"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4.5 shrink-0",
                        active ? "text-primary-strong" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    {active ? (
                      <span className="size-1.5 rounded-full bg-primary-strong" aria-hidden="true" />
                    ) : null}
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
                  className="h-10 w-full justify-start gap-3 rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted"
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
            onClick={close}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to public site
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
