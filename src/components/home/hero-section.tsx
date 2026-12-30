import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CircleCheck,
  HeartPulse,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import heroImage from "../../../public/images/hero-consultation.webp";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SiteLink } from "@/components/shared/site-link";
import { buttonVariants } from "@/components/ui/button";
import { HOME_SECTION_LINKS } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

/** Short, verifiable platform highlights — no invented statistics or claims. */
const heroHighlights = [
  "Verified specialist profiles",
  "Transparent consultation fees",
  "Secure patient accounts",
] as const;

/**
 * Homepage hero: headline, description and primary calls to action beside a
 * healthcare consultation photo. Server Component with no client JavaScript.
 */
export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-border/70 bg-gradient-to-br from-primary-subtle via-background to-secondary-subtle"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-dot-grid opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
        <div className="absolute -top-28 -right-24 size-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-36 -left-24 size-96 rounded-full bg-secondary/10 blur-3xl" />
      </div>

      <ResponsiveContainer className="grid items-center gap-14 pt-12 pb-16 sm:pt-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 lg:pt-20 lg:pb-24">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/80 px-3 py-1 text-xs font-medium text-primary-subtle-foreground shadow-xs backdrop-blur">
            <HeartPulse className="size-3.5" aria-hidden="true" />
            Telehealth appointments made simple
          </p>

          <h1
            id="hero-heading"
            className="mt-5 font-heading text-4xl leading-[1.1] font-bold tracking-tight text-foreground text-balance sm:text-5xl lg:text-[3.4rem]"
          >
            Find the Right Doctor,{" "}
            <span className="text-primary-strong">Anytime, Anywhere.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Connect with trusted healthcare professionals and book appointments easily with CareSync.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href={ROUTES.doctors}
              className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")}
            >
              Find Doctors
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <SiteLink
              href={HOME_SECTION_LINKS.howItWorks}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 bg-card/80 px-6 text-base backdrop-blur hover:bg-card",
              )}
            >
              How It Works
              <ArrowDown className="size-4" aria-hidden="true" />
            </SiteLink>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-muted-foreground">
            {heroHighlights.map((highlight) => (
              <li key={highlight} className="inline-flex items-center gap-1.5">
                <CircleCheck className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
                {highlight}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-md sm:max-w-xl lg:max-w-none">
          <div
            aria-hidden="true"
            className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary/15 via-transparent to-secondary/15 blur-2xl"
          />

          <div className="relative rounded-[2rem] border border-card bg-card/90 p-2 shadow-elevated backdrop-blur">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] sm:aspect-[16/10] lg:aspect-[6/5]">
              <Image
                src={heroImage}
                alt="A doctor explaining scan results to a patient during a consultation"
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 1024px) 520px, (min-width: 640px) 600px, 100vw"
                className="object-cover"
              />
            </div>
          </div>

          {/* Generic product highlights, not live data. */}
          <div className="absolute -bottom-6 left-3 flex items-center gap-3 rounded-2xl border border-border bg-card/95 px-3.5 py-3 shadow-elevated backdrop-blur sm:left-6 sm:px-4">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary-strong"
              aria-hidden="true"
            >
              <CalendarCheck className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                Easy appointment booking
              </span>
              <span className="block text-xs text-muted-foreground">
                Choose a time that works for you
              </span>
            </span>
          </div>

          <div className="absolute -top-5 right-3 hidden items-center gap-2.5 rounded-2xl border border-border bg-card/95 px-3.5 py-3 shadow-elevated backdrop-blur sm:right-6 sm:flex">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary-subtle text-secondary-strong"
              aria-hidden="true"
            >
              <BadgeCheck className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                Verified specialists
              </span>
              <span className="block text-xs text-muted-foreground">
                Approved before they are listed
              </span>
            </span>
          </div>
        </div>
      </ResponsiveContainer>
    </section>
  );
}
