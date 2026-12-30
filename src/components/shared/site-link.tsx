"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, MouseEventHandler } from "react";
import { ROUTES } from "@/constants/routes";
import { useHash } from "@/hooks/use-hash";
import { isHashHref, returnHomeFromCurrentPage } from "@/lib/home-navigation";

export type SiteLinkProps = ComponentProps<typeof Link>;

/**
 * Public-site navigation link.
 *
 * - Homepage section links (`/#specialties`, `/#how-it-works`, …) render as
 *   native anchors so the browser performs fragment navigation: the URL
 *   updates, `hashchange` fires (updating the active navbar item), and the
 *   section's `scroll-margin-top` keeps it clear of the sticky header.
 *   `next/link` only pushes history with `pushState`, which fires no event.
 * - The home link (`/`) returns to the top in place — clearing an active
 *   section fragment — when the visitor is already on the homepage.
 * - Every other link is a regular `next/link` with prefetching.
 */
export function SiteLink({ href, onClick, ...props }: SiteLinkProps) {
  const pathname = usePathname();
  const hash = useHash();

  const handleClick: MouseEventHandler<HTMLAnchorElement> = (event) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }
    if (href === ROUTES.home && returnHomeFromCurrentPage(pathname, hash)) {
      event.preventDefault();
    }
  };

  if (typeof href === "string" && isHashHref(href)) {
    return <a href={href} onClick={handleClick} {...props} />;
  }

  return <Link href={href} onClick={handleClick} {...props} />;
}
