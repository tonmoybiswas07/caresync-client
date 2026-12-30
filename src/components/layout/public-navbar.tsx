"use client";

import {
  CalendarCheck,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "@/components/auth/logout-button";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { Logo } from "@/components/shared/logo";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SiteLink } from "@/components/shared/site-link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  BOOK_APPOINTMENT_NAV,
  PUBLIC_NAV_ITEMS,
  isNavItemActive,
  isPublicNavItemActive,
} from "@/constants/navigation";
import { ROLE_META, isUserRole } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { useHash } from "@/hooks/use-hash";
import { useHydrated } from "@/hooks/use-hydrated";
import { useSignOut } from "@/hooks/use-sign-out";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { UserRole } from "@/types/auth";

const [loginItem] = AUTH_NAV_ITEMS;

/** Dashboard home for the signed-in role; unknown roles land on `/unauthorized`. */
function getDashboardHref(role: UserRole | null): string {
  return isUserRole(role) ? ROLE_META[role].homePath : ROUTES.unauthorized;
}

/**
 * Public site header: brand, primary navigation, and auth-aware actions.
 *
 * - Desktop (lg+): inline links plus either Login / Book Appointment (guests)
 *   or Dashboard / Book Appointment / account menu (signed-in users).
 * - Below lg: an accessible Sheet menu with the same links and account actions.
 *
 * Active items are marked with a visual indicator and `aria-current="page"`.
 * Homepage section links (`/#specialties`, `/#how-it-works`) become active when
 * their fragment is in the URL; Home steps aside while a section is active.
 */
export function PublicNavbar() {
  const pathname = usePathname();
  const hash = useHash();
  const hydrated = useHydrated();
  const { isAuthenticated, user, role } = useAuth();

  // Prerendered pages shared by many URLs (such as the 404 page) cannot know
  // the requested pathname on the server. Defer pathname-based active states
  // until after hydration so the first client render matches the server HTML,
  // then mark the current item. Hash-based section states are already
  // hydration-safe through `useHash`.
  const activePathname = hydrated ? pathname : null;
  const { signOut, isSigningOut } = useSignOut();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  const signedIn = isAuthenticated && user !== null;
  const dashboardHref = getDashboardHref(role ?? user?.role ?? null);
  const roleLabel = isUserRole(role) ? ROLE_META[role].label : "Account";
  const displayName = user?.name?.trim() || "Your account";
  const initials = getInitials(displayName) || "CS";
  const showLogin = !signedIn;
  const bookHref = signedIn
    ? BOOK_APPOINTMENT_NAV.authenticatedHref
    : BOOK_APPOINTMENT_NAV.guestHref;
  const dashboardActive = signedIn && isNavItemActive(activePathname, { href: dashboardHref });
  const bookActive = isNavItemActive(activePathname, { href: bookHref });

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <ResponsiveContainer className="flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = isPublicNavItemActive(activePathname, hash, item);
            return (
              <SiteLink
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
              </SiteLink>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {showLogin ? (
            <>
              <Link
                href={loginItem.href}
                aria-current={isNavItemActive(activePathname, loginItem) ? "page" : undefined}
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-9 px-3.5")}
              >
                <LogIn className="size-4" aria-hidden="true" />
                {loginItem.label}
              </Link>
              <Link
                href={bookHref}
                aria-current={bookActive ? "page" : undefined}
                className={cn(buttonVariants({ size: "sm" }), "h-9 px-4")}
              >
                <CalendarCheck className="size-4" aria-hidden="true" />
                {BOOK_APPOINTMENT_NAV.label}
              </Link>
            </>
          ) : (
            <>
              <Link
                href={dashboardHref}
                aria-current={dashboardActive ? "page" : undefined}
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-9 px-3.5")}
              >
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Dashboard
              </Link>
              <Link
                href={bookHref}
                aria-current={bookActive ? "page" : undefined}
                className={cn(buttonVariants({ size: "sm" }), "h-9 px-4")}
              >
                <CalendarCheck className="size-4" aria-hidden="true" />
                {BOOK_APPOINTMENT_NAV.label}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Account menu for ${displayName}`}
                  className="group ml-1 inline-flex items-center gap-1 rounded-full p-0.5 pr-1.5 text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[popup-open]:bg-muted"
                >
                  <Avatar className="size-8">
                    {user?.profileImage ? <AvatarImage src={user.profileImage} alt="" /> : null}
                    <AvatarFallback className="text-xs font-semibold">{initials}</AvatarFallback>
                  </Avatar>
                  <ChevronDown
                    className="size-4 text-muted-foreground transition-transform group-data-[popup-open]:rotate-180"
                    aria-hidden="true"
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={10} className="w-64">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="px-2 py-2 font-normal">
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {displayName}
                        </span>
                        {user?.email ? (
                          <span className="truncate text-xs font-normal text-muted-foreground">
                            {user.email}
                          </span>
                        ) : null}
                        <span className="mt-1.5">
                          <Badge variant="secondary">{roleLabel}</Badge>
                        </span>
                      </span>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href={dashboardHref} />}>
                    <LayoutDashboard aria-hidden="true" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={bookHref} />}>
                    <CalendarCheck aria-hidden="true" />
                    {BOOK_APPOINTMENT_NAV.label}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isSigningOut}
                    onClick={() => void signOut()}
                  >
                    {isSigningOut ? (
                      <LoadingSpinner label="" size="sm" className="text-current" />
                    ) : (
                      <LogOut aria-hidden="true" />
                    )}
                    {isSigningOut ? "Signing out…" : "Sign out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation menu"
              />
            }
          >
            <Menu className="size-5" aria-hidden="true" />
          </SheetTrigger>
          <SheetContent side="right" className="w-[min(20rem,85vw)] sm:max-w-xs">
            <SheetHeader className="border-b border-border text-left">
              <SheetTitle>
                <Logo onNavigate={closeMobile} />
              </SheetTitle>
              <SheetDescription className="sr-only">
                CareSync site navigation and account links
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-6">
              <nav aria-label="Mobile primary" className="flex flex-col gap-1">
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const active = isPublicNavItemActive(activePathname, hash, item);
                  const Icon = item.icon;
                  return (
                    <SiteLink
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
                    </SiteLink>
                  );
                })}
              </nav>

              {signedIn ? (
                <div className="mt-auto space-y-4 border-t border-border pt-5">
                  <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3">
                    <Avatar className="size-10">
                      {user?.profileImage ? <AvatarImage src={user.profileImage} alt="" /> : null}
                      <AvatarFallback className="text-sm font-semibold">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {displayName}
                      </p>
                      {user?.email ? (
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      ) : null}
                      <p className="mt-0.5 truncate text-xs font-medium text-primary-strong">
                        {roleLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <Link
                      href={dashboardHref}
                      onClick={closeMobile}
                      aria-current={dashboardActive ? "page" : undefined}
                      className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                    >
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      Dashboard
                    </Link>
                    <Link
                      href={bookHref}
                      onClick={closeMobile}
                      className={cn(buttonVariants(), "w-full")}
                    >
                      <CalendarCheck className="size-4" aria-hidden="true" />
                      {BOOK_APPOINTMENT_NAV.label}
                    </Link>
                    <LogoutButton variant="outline" className="w-full" />
                  </div>
                </div>
              ) : (
                <div className="mt-auto flex flex-col gap-2.5 border-t border-border pt-5">
                  <Link
                    href={loginItem.href}
                    onClick={closeMobile}
                    aria-current={isNavItemActive(activePathname, loginItem) ? "page" : undefined}
                    className={cn(buttonVariants({ variant: "outline" }), "w-full")}
                  >
                    <LogIn className="size-4" aria-hidden="true" />
                    {loginItem.label}
                  </Link>
                  <Link
                    href={bookHref}
                    onClick={closeMobile}
                    className={cn(buttonVariants(), "w-full")}
                  >
                    <CalendarCheck className="size-4" aria-hidden="true" />
                    {BOOK_APPOINTMENT_NAV.label}
                  </Link>
                  <p className="pt-1 text-center text-xs leading-5 text-muted-foreground">
                    <UserRound className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
                    Booking uses your CareSync patient account.
                  </p>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </ResponsiveContainer>
    </header>
  );
}
