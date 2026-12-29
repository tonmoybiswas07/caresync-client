import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/shared/logo";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { ROUTES } from "@/constants/routes";

/**
 * Layout for authentication pages (login, registration): branded header with a
 * link back to the public site, a centered content area, and a short trust
 * footer. Individual pages control their own card width.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <ResponsiveContainer className="flex h-16 items-center justify-between gap-4">
          <Logo />
          <Link
            href={ROUTES.home}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </ResponsiveContainer>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center py-8 sm:py-10 lg:py-14">
        <ResponsiveContainer size="default" className="flex justify-center">
          {children}
        </ResponsiveContainer>
      </main>

      <footer className="border-t border-border bg-card py-5 text-center text-xs text-muted-foreground">
        <ResponsiveContainer className="flex items-center justify-center gap-1.5">
          <ShieldCheck className="size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
          <span>Secure access to your CareSync workspace.</span>
        </ResponsiveContainer>
      </footer>
    </div>
  );
}
