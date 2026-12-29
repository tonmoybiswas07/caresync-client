import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { Logo } from "@/components/shared/logo";
import { ROUTES } from "@/constants/routes";

/**
 * Layout for authentication pages (login, registration).
 * The pages themselves arrive with the authentication feature.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-hero-glow">
      <header className="border-b border-border/60 bg-background/70 backdrop-blur">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Logo />
          <Link
            href={ROUTES.home}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </Container>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center py-12">
        <Container size="narrow" className="flex justify-center">
          {children}
        </Container>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          Sign-in and registration flows will live in this route group.
        </span>
      </footer>
    </div>
  );
}
