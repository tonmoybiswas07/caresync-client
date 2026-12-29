import { ArrowLeft, House } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for could not be found.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicNavbar />

      <main id="main-content" className="flex flex-1 items-center justify-center py-16 sm:py-24">
        <ResponsiveContainer size="narrow">
          <div className="flex flex-col items-center gap-6 text-center">
            <p
              className="font-heading text-7xl font-extrabold tracking-tight text-primary-strong sm:text-8xl"
              aria-hidden="true"
            >
              404
            </p>

            <div className="space-y-2">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                We couldn&apos;t find that page
              </h1>
              <p className="mx-auto max-w-md text-base leading-7 text-muted-foreground">
                The page may have moved, or it belongs to a workspace that hasn&apos;t been built
                yet. Check the address or head back to the CareSync home page.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Link href={ROUTES.home} className={cn(buttonVariants({ size: "lg" }))}>
                <House className="size-4" aria-hidden="true" />
                Back to home
              </Link>
              <Link
                href={ROUTES.doctors}
                className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Find doctors
              </Link>
            </div>
          </div>
        </ResponsiveContainer>
      </main>

      <PublicFooter />
    </div>
  );
}
