import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import { ROLE_META } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import type { UserRole } from "@/types/auth";
import { Container } from "./container";

export interface RoleShellProps {
  role: UserRole;
  children: ReactNode;
}

/**
 * Shared chrome for role-area placeholders (patient, operator, admin).
 * Navigation items for each workspace will be added alongside its features.
 */
export function RoleShell({ role, children }: RoleShellProps) {
  const meta = ROLE_META[role];

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border/70 bg-card/70">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Logo />
          <Badge variant="secondary" className="h-6 rounded-full px-3 text-xs font-medium">
            {meta.portalName}
          </Badge>
        </Container>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border/70">
        <Container className="flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Access control is enforced by the CareSync API.
          </span>
          <Link
            href={ROUTES.home}
            className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to home
          </Link>
        </Container>
      </footer>
    </div>
  );
}
