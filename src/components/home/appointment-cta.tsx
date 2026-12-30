import { ArrowRight, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

/**
 * Closing call-to-action panel. Uses the CareSync teal-to-blue brand gradient
 * (strong shades keep white text at WCAG AA contrast) and links to the doctor
 * directory.
 */
export function AppointmentCta() {
  return (
    <section aria-labelledby="appointment-cta-heading" className="bg-background py-14 sm:py-16">
      <ResponsiveContainer>
        <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-primary-strong via-primary-strong to-secondary-strong px-6 py-12 text-center shadow-elevated sm:px-12 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-dot-grid opacity-20" />
            <div className="absolute -top-24 -right-16 size-72 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-28 -left-16 size-72 rounded-full bg-secondary/40 blur-3xl" />
          </div>

          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4">
            <span
              className="flex size-12 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25"
              aria-hidden="true"
            >
              <CalendarCheck className="size-6" />
            </span>

            <h2
              id="appointment-cta-heading"
              className="font-heading text-3xl font-bold tracking-tight text-balance text-white sm:text-4xl"
            >
              Ready to Book Your Appointment?
            </h2>

            <p className="max-w-xl text-base leading-7 text-white">
              Find a specialist, choose a time that works for you, and take the next step in your
              care with CareSync.
            </p>

            <Link
              href={ROUTES.doctors}
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-2 h-12 bg-card px-6 text-base text-primary-strong shadow-sm hover:bg-primary-subtle active:bg-primary-subtle",
              )}
            >
              Find a Doctor
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </ResponsiveContainer>
    </section>
  );
}
