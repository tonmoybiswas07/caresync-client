import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { Badge } from "@/components/ui/badge";
import { Container } from "./container";

const publicNavItems = [
  { href: "/#foundation", label: "Foundation" },
  { href: "/#portals", label: "Role portals" },
] as const;

/** Header for public pages. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />

        <div className="flex items-center gap-5">
          <nav aria-label="Primary" className="hidden items-center gap-5 md:flex">
            {publicNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Badge
            variant="secondary"
            className="h-6 gap-1.5 rounded-full px-2.5 text-xs font-medium text-secondary-foreground"
          >
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            Frontend foundation
          </Badge>
        </div>
      </Container>
    </header>
  );
}
