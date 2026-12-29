import { HeartPulse, Mail } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { FOOTER_PATIENT_LINKS, FOOTER_QUICK_LINKS, type FooterLink } from "@/constants/navigation";
import { siteConfig } from "@/config/site";

function FooterLinkList({ title, links }: { title: string; links: readonly FooterLink[] }) {
  return (
    <div className="space-y-3">
      <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">{title}</h2>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="rounded-sm text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Public site footer. Contact details are intentionally not invented — the
 * contact block states that official channels will be published here.
 */
export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <ResponsiveContainer className="py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-8">
          <div className="max-w-sm space-y-4">
            <Logo />
            <p className="text-sm leading-6 text-muted-foreground">{siteConfig.description}</p>
          </div>

          <FooterLinkList title="Quick links" links={FOOTER_QUICK_LINKS} />
          <FooterLinkList title="Patient resources" links={FOOTER_PATIENT_LINKS} />

          <div className="space-y-3">
            <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">
              Contact
            </h2>
            <p className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
              <Mail className="mt-1 size-4 shrink-0 text-primary-strong" aria-hidden="true" />
              <span>
                Official support channels and contact details will be published here before launch.
              </span>
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© CareSync. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            <HeartPulse className="size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
            Specialist care, kept in sync.
          </p>
        </div>
      </ResponsiveContainer>
    </footer>
  );
}
