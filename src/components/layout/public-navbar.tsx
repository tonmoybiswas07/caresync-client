"use client";

import { LogIn, Menu, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/shared/logo";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AUTH_NAV_ITEMS,
  PUBLIC_NAV_ITEMS,
  isNavItemActive,
} from "@/constants/navigation";
import { cn } from "@/lib/utils";

const [loginItem, registerItem] = AUTH_NAV_ITEMS;

/**
 * Public site header: brand, primary navigation, and account entry points.
 * Desktop shows inline links; mobile opens a Sheet menu. Active routes are
 * marked with both a visual indicator and `aria-current="page"`.
 */
export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <ResponsiveContainer className="flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = isNavItemActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  active
                    ? "bg-primary-subtle text-primary-subtle-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary-strong"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href={loginItem.href}
            aria-current={isNavItemActive(pathname, loginItem) ? "page" : undefined}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-9 px-3.5")}
          >
            <LogIn className="size-4" aria-hidden="true" />
            {loginItem.label}
          </Link>
          <Link
            href={registerItem.href}
            aria-current={isNavItemActive(pathname, registerItem) ? "page" : undefined}
            className={cn(buttonVariants({ size: "sm" }), "h-9 px-4")}
          >
            <UserPlus className="size-4" aria-hidden="true" />
            {registerItem.label}
          </Link>
        </div>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                className="md:hidden"
                aria-label="Open navigation menu"
              />
            }
          >
            <Menu className="size-5" aria-hidden="true" />
          </SheetTrigger>
          <SheetContent side="right" className="w-[min(20rem,85vw)] sm:max-w-xs">
            <SheetHeader className="border-b border-border text-left">
              <SheetTitle>
                <Logo />
              </SheetTitle>
              <SheetDescription className="sr-only">
                CareSync site navigation and account links
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-6">
              <nav aria-label="Mobile primary" className="flex flex-col gap-1">
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const active = isNavItemActive(pathname, item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMobile}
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
                          "size-4 shrink-0",
                          active ? "text-primary-strong" : "text-muted-foreground",
                        )}
                        aria-hidden="true"
                      />
                      <span className="flex-1">{item.label}</span>
                      {active ? (
                        <span className="size-1.5 rounded-full bg-primary-strong" aria-hidden="true" />
                      ) : null}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto flex flex-col gap-2.5 border-t border-border pt-5">
                <Link
                  href={loginItem.href}
                  onClick={closeMobile}
                  aria-current={isNavItemActive(pathname, loginItem) ? "page" : undefined}
                  className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  {loginItem.label}
                </Link>
                <Link
                  href={registerItem.href}
                  onClick={closeMobile}
                  aria-current={isNavItemActive(pathname, registerItem) ? "page" : undefined}
                  className={cn(buttonVariants(), "w-full")}
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                  {registerItem.label}
                </Link>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </ResponsiveContainer>
    </header>
  );
}
