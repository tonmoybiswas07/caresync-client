import { HeartPulse } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SiteLink } from "@/components/shared/site-link";
import {
  FOOTER_ACCOUNT_LINKS,
  FOOTER_DOCTOR_LINKS,
  FOOTER_QUICK_LINKS,
  type FooterLink,
} from "@/constants/navigation";
import { siteConfig } from "@/config/site";

function FooterLinkList({ title, links }: { title: string; links: readonly FooterLink[] }) {
  return (
    <nav aria-label={title} className="space-y-3">
      <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">{title}</h2>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.href}`}>
            <SiteLink
              href={link.href}
              className="rounded-sm text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {link.label}
            </SiteLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Copyright year cached at build time. Read through `"use cache"` because
 * Cache Components disallow reading the current time during prerendering.
 */
async function getCopyrightYear(): Promise<number> {
  "use cache";
  return new Date().getFullYear();
}

/**
 * Public site footer: brand, short platform description, quick links, doctor
 * discovery links, account links and copyright. Every link points to a real
 * CareSync route or homepage section — no placeholder contact details or
 * social profiles are invented.
 */
export async function PublicFooter() {
  const year = await getCopyrightYear();

  return (
    <footer className="border-t border-border bg-card">
      <ResponsiveContainer className="py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-8">
          <div className="max-w-sm space-y-4">
            <Logo />
            <p className="text-sm leading-6 text-muted-foreground">
              {siteConfig.shortDescription} Find doctors, explore specialties, and book
              appointments in one place.
            </p>
          </div>

          <FooterLinkList title="Quick links" links={FOOTER_QUICK_LINKS} />
          <FooterLinkList title="Doctor discovery" links={FOOTER_DOCTOR_LINKS} />
          <FooterLinkList title="Account" links={FOOTER_ACCOUNT_LINKS} />
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} CareSync. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            <HeartPulse className="size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
            Specialist care, kept in sync.
          </p>
        </div>
      </ResponsiveContainer>
    </footer>
  );
}
