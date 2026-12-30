import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { UnauthorizedPanel } from "./_components/unauthorized-panel";

export const metadata: Metadata = {
  title: "Access denied",
  description: "Your CareSync account does not have permission to view this page.",
  robots: { index: false, follow: false },
};

/**
 * Standalone access-denied page (`/unauthorized`). It is intentionally outside
 * the role workspace layouts so redirecting here can never loop through a
 * guard. Guests and authenticated users both see a clear explanation with
 * role-aware navigation back to their dashboard or the public home page.
 */
export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <ResponsiveContainer className="flex h-16 items-center justify-between gap-4">
          <Logo />
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <ShieldAlert className="size-4 text-destructive-strong" aria-hidden="true" />
            Restricted area
          </span>
        </ResponsiveContainer>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center py-10 sm:py-16">
        <ResponsiveContainer size="narrow" className="flex justify-center">
          <UnauthorizedPanel />
        </ResponsiveContainer>
      </main>

      <footer className="border-t border-border bg-card py-5 text-center text-xs text-muted-foreground">
        <ResponsiveContainer className="flex items-center justify-center gap-1.5">
          <ShieldCheck className="size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
          <span>CareSync enforces workspace access by role on every API request.</span>
        </ResponsiveContainer>
      </footer>
    </div>
  );
}
