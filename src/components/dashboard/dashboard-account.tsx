"use client";

import { UserRound } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

/** Optional account summary shown only when no authenticated session user exists. */
export interface DashboardUser {
  name: string;
  email?: string | null;
  image?: string | null;
}

export interface DashboardAccountProps {
  /** Optional summary used only when no authenticated user is available. */
  fallbackUser?: DashboardUser | null;
}

/**
 * Authenticated account summary and sign-out control for the dashboard header.
 * Reads the real backend-validated user from `useAuth()`; no placeholder user
 * is shown when the session is empty.
 */
export function DashboardAccount({ fallbackUser = null }: DashboardAccountProps) {
  const { user } = useAuth();

  const userName = (user?.name ?? fallbackUser?.name ?? "").trim();
  const email = user?.email ?? fallbackUser?.email ?? null;
  const image = user?.profileImage ?? fallbackUser?.image ?? null;

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {userName || email ? (
        <div className="flex items-center gap-2.5 border-l border-border pl-2 sm:pl-3">
          <Avatar className="size-9">
            {image ? <AvatarImage src={image} alt="" /> : null}
            <AvatarFallback>
              {getInitials(userName) || <UserRound className="size-4" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden min-w-0 leading-tight md:block">
            <p className="max-w-36 truncate text-sm font-medium text-foreground">
              {userName || "Account"}
            </p>
            {email ? (
              <p className="max-w-36 truncate text-xs text-muted-foreground">{email}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <LogoutButton />
    </div>
  );
}
