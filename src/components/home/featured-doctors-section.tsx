"use client";

import { ArrowRight, RotateCw, Stethoscope } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { DoctorCard } from "@/components/healthcare/doctor-card";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button, buttonVariants } from "@/components/ui/button";
import { HOME_SECTION_IDS } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { buildDoctorProfileHref } from "@/lib/doctor-search";
import { cn } from "@/lib/utils";
import { listPublicDoctors } from "@/services/doctor.service";

/** Number of featured doctor cards shown on the homepage. */
const FEATURED_DOCTORS_LIMIT = 6;

/**
 * Top-rated approved doctors from `GET /api/v1/doctors`
 * (`sortBy=rating&order=desc&limit=6&page=1`). Module-level loader so the
 * resource hook keeps a stable identity.
 */
function loadFeaturedDoctors(signal: AbortSignal) {
  return listPublicDoctors(
    { sortBy: "rating", order: "desc", limit: FEATURED_DOCTORS_LIMIT, page: 1 },
    signal,
  );
}

/**
 * Featured doctors section. Every value comes from the public doctor API; no
 * ratings, reviews, fees or experience are invented. Profile and booking
 * actions both open the doctor profile route (`/doctors/:id`), which hosts the
 * booking flow once that page ships. Loading, empty and error states (with
 * retry) are isolated so a failing doctor API never breaks the homepage.
 */
export function FeaturedDoctorsSection() {
  const { status, data, errorMessage, reload } = useAsyncResource(loadFeaturedDoctors);
  const doctors = status === "success" ? (data?.results ?? []) : [];

  return (
    <section
      id={HOME_SECTION_IDS.featuredDoctors}
      aria-labelledby="featured-doctors-heading"
      className="scroll-mt-20 border-y border-border bg-card py-14 sm:py-16"
    >
      <ResponsiveContainer>
        <SectionHeading
          id="featured-doctors-heading"
          size="lg"
          eyebrow="Featured doctors"
          title="Trusted specialists on CareSync"
          description="A selection of approved doctors from the CareSync directory, sorted by patient rating."
          actions={
            <Link
              href={ROUTES.doctors}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              View All Doctors
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-8">
          {status === "loading" ? (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
            >
              <span className="sr-only">Loading featured doctors</span>
              {Array.from({ length: FEATURED_DOCTORS_LIMIT }).map((_, index) => (
                <LoadingSkeleton key={index} variant="card" decorative />
              ))}
            </div>
          ) : null}

          {status === "error" ? (
            <ErrorState
              title="We couldn't load featured doctors"
              description={errorMessage ?? undefined}
              className="rounded-2xl border border-dashed border-border bg-background/60 py-10"
              action={
                <Button type="button" variant="outline" size="sm" onClick={reload}>
                  <RotateCw className="size-4" aria-hidden="true" />
                  Try again
                </Button>
              }
            />
          ) : null}

          {status === "success" && doctors.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No doctors listed yet"
              description="Approved doctors will appear here as soon as their profiles are verified and active on CareSync."
              className="rounded-2xl border border-dashed border-border bg-background/60 py-12"
            />
          ) : null}

          {status === "success" && doctors.length > 0 ? (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {doctors.map((doctor) => {
                const profileHref = buildDoctorProfileHref(doctor.id);

                return (
                  <li key={doctor.id} className="h-full">
                    <DoctorCard
                      doctor={doctor}
                      href={profileHref}
                      actions={
                        <>
                          <Link
                            href={profileHref}
                            aria-label={`View profile: ${doctor.name}`}
                            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                          >
                            View Profile
                          </Link>
                          <Link
                            href={profileHref}
                            aria-label={`Book appointment with ${doctor.name}`}
                            className={cn(buttonVariants({ size: "sm" }))}
                          >
                            Book Appointment
                          </Link>
                        </>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </ResponsiveContainer>
    </section>
  );
}
